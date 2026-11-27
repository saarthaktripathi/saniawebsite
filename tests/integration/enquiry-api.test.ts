import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/v1/enquiries/route";
import { db } from "@/lib/database/client";
import { REFERENCE_PATTERN, verifyConfirmationToken } from "@/lib/crm/reference";
import { CTX, makeUser, payrollInput, post, resetData, talentInput, franchiseInput } from "../support/fixtures";
import { getEnquiryForActor, listEnquiries } from "@/lib/crm/admin-service";

beforeEach(resetData);

describe("POST /api/v1/enquiries (Forms and CRM)", () => {
  it("QA-012: persists a valid employer enquiry with a durable reference, consent and outbox", async () => {
    const res = await POST(post(talentInput()));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.reference).toMatch(REFERENCE_PATTERN);
    expect(verifyConfirmationToken(body.reference, body.token)).toBe(true);
    const e = await db.enquiry.findUniqueOrThrow({ where: { reference: body.reference }, include: { consents: true, outbox: true, contact: true } });
    expect(e.departmentKey).toBe("recruitment");
    expect(e.contact.phone).toBe("+919876543210");
    expect((e.details as Record<string, unknown>).salaryRange).toBe("₹25,001 – ₹40,000");
    expect(e.consents.map((c) => [c.purpose, c.granted])).toEqual(expect.arrayContaining([["ENQUIRY_RESPONSE", true], ["MARKETING", false]]));
    expect(e.consents.every((c) => /draft/.test(c.noticeVersion))).toBe(true);
    expect(e.outbox.map((o) => o.type)).toEqual(expect.arrayContaining(["enquiry.acknowledgement", "enquiry.internal_alert"]));
  });

  it("QA-013: invalid input returns accessible field errors and stores nothing", async () => {
    const res = await POST(post(talentInput({ email: "not-an-email", details: {} })));
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.fields.email).toBeTruthy();
    expect(body.fields["details.jobTitle"]).toBeTruthy();
    expect(await db.enquiry.count()).toBe(0);
  });

  it("QA-014: double submission with the same key creates one record and replays the reference", async () => {
    const key = "doublesubmitkey0000000001";
    const [a, b] = await Promise.all([POST(post(talentInput(), { key })), POST(post(talentInput(), { key }))]);
    const statuses = [a.status, b.status].sort();
    expect(statuses[0]).toBeLessThanOrEqual(201);
    const refs = new Set([(await a.json()).reference, (await b.json()).reference].filter(Boolean));
    expect(refs.size).toBe(1);
    expect(await db.enquiry.count()).toBe(1);
    const replay = await POST(post(talentInput(), { key }));
    expect(replay.status).toBe(200);
    const conflict = await POST(post(talentInput({ fullName: "Someone Else" }), { key }));
    expect(conflict.status).toBe(409);
    expect(await db.enquiry.count()).toBe(1);
  });

  it("QA-015: a database failure never produces a success or a reference", async () => {
    const prisma = globalThis.__prisma!;
    const original = prisma.$transaction.bind(prisma);
    (prisma as unknown as { $transaction: unknown }).$transaction = async () => {
      throw new Error("simulated outage");
    };
    try {
      const res = await POST(post(talentInput()));
      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.reference).toBeUndefined();
      expect(body.message).toMatch(/Nothing was submitted/);
    } finally {
      (prisma as unknown as { $transaction: unknown }).$transaction = original;
    }
    expect(await db.enquiry.count()).toBe(0);
  });

  it("rejects cross-origin posts, missing idempotency keys, wrong media types and honeypot fills", async () => {
    expect((await POST(post(talentInput(), { origin: "https://evil.example" }))).status).toBe(403);
    const noKey = new Request("http://localhost:3000/api/v1/enquiries", { method: "POST", headers: { "content-type": "application/json", origin: "http://localhost:3000" }, body: "{}" });
    expect((await POST(noKey)).status).toBe(400);
    const text = new Request("http://localhost:3000/api/v1/enquiries", { method: "POST", headers: { "content-type": "text/plain", origin: "http://localhost:3000", "idempotency-key": "k".repeat(20) }, body: "x" });
    expect((await POST(text)).status).toBe(415);
    expect((await POST(post(talentInput({ website_confirm: "bot" })))).status).toBe(400);
    expect(await db.enquiry.count()).toBe(0);
  });

  it("rate-limits abusive clients by IP", async () => {
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await POST(post(talentInput({ email: `a${i}@example.com` }), { ip: "203.0.113.9" }))).status;
    expect(last).toBe(429);
  });

  it("QA-017: an unowned queue lands in the monitored fallback queue with an alert", async () => {
    const res = await POST(post(talentInput()));
    const e = await db.enquiry.findUniqueOrThrow({ where: { reference: (await res.json()).reference }, include: { outbox: true } });
    expect(e.routingState).toBe("FALLBACK");
    expect(e.outbox.some((o) => o.type === "crm.fallback_alert")).toBe(true);

    const owner = await makeUser(["RECRUITMENT_MANAGER"], ["recruitment"]);
    await db.department.update({ where: { key: "recruitment" }, data: { primaryOwnerId: owner.id } });
    const res2 = await POST(post(talentInput({ email: "b@example.com" })));
    const e2 = await db.enquiry.findUniqueOrThrow({ where: { reference: (await res2.json()).reference }, include: { outbox: true } });
    expect(e2.routingState).toBe("ROUTED");
    expect(e2.outbox.some((o) => o.type === "crm.fallback_alert")).toBe(false);
  });

  it("QA-018: payroll consultations go to the private finance queue, invisible to other staff", async () => {
    const res = await POST(post(payrollInput()));
    const ref = (await res.json()).reference;
    const e = await db.enquiry.findUniqueOrThrow({ where: { reference: ref } });
    expect(e.departmentKey).toBe("payroll-finance");
    expect(e.restricted).toBe(true);

    const ops = await makeUser(["OPERATIONS_MANAGER"]);
    const content = await makeUser(["CONTENT_MANAGER"]);
    const superAdmin = await makeUser(["SUPER_ADMIN"]);
    const payroll = await makeUser(["PAYROLL_MANAGER"], ["payroll-finance"]);
    expect((await listEnquiries(ops, {})).total).toBe(0);
    expect((await listEnquiries(content, {})).total).toBe(0);
    expect((await listEnquiries(superAdmin, {})).total).toBe(0);
    expect((await listEnquiries(payroll, {})).total).toBe(1);
    expect(await getEnquiryForActor(ops, e.id, CTX)).toBeNull();
    expect(await db.auditLog.count({ where: { action: "enquiry.read", outcome: "DENIED", actorId: ops.id } })).toBe(1);
    expect(await getEnquiryForActor(payroll, e.id, CTX)).not.toBeNull();
    expect(await db.auditLog.count({ where: { action: "enquiry.read.restricted", actorId: payroll.id } })).toBe(1);
  });

  it("partner applications are created for review, never approved", async () => {
    const res = await POST(post(franchiseInput()));
    expect(res.status).toBe(201);
    const app = await db.partnershipApplication.findFirstOrThrow();
    expect(app.partnerKey).toBe("job-mitra-franchise");
    expect(app.status).toBe("SUBMITTED");
  });

  it("flags possible duplicates for review instead of rejecting them", async () => {
    await POST(post(talentInput()));
    const res = await POST(post(talentInput()));
    const e = await db.enquiry.findUniqueOrThrow({ where: { reference: (await res.json()).reference } });
    expect(e.possibleDuplicateOfId).not.toBeNull();
  });
});
