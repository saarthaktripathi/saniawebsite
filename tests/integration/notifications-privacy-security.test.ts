import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/database/client";
import { submitEnquiry } from "@/lib/crm/enquiry-service";
import { enquirySchema } from "@/lib/validation/enquiry";
import { FORMS_BY_KEY } from "@/config/forms";
import { processOutboxBatch } from "@/lib/notifications/worker";
import { setEmailProviderForTests, type EmailProvider } from "@/lib/notifications/providers";
import { withdrawMarketing, createPrivacyRequest } from "@/lib/privacy/privacy-service";
import { signWebhook, verifyAndRecordWebhook } from "@/lib/security/webhook";
import { rateLimit } from "@/lib/security/rate-limit";
import { POST as preferencesPOST } from "@/app/api/v1/privacy/preferences/route";
import { payrollInput, resetData, talentInput } from "../support/fixtures";

beforeEach(resetData);

let seq = 0;
async function create(input: Record<string, unknown>) {
  const data = enquirySchema(FORMS_BY_KEY[input.formKey as string]!).parse(input);
  const r = await submitEnquiry(data, { idempotencyKey: `np${Date.now()}${++seq}abcdefgh`, requestHash: `h${seq}` });
  return db.enquiry.findUniqueOrThrow({ where: { reference: r.reference } });
}

const failing: EmailProvider = { name: "test-down", send: async () => ({ status: "failed", error: "connection refused", retryable: true }) };
const sent: string[] = [];
const working: EmailProvider = {
  name: "test-ok",
  send: async (m) => {
    sent.push(m.to);
    return { status: "sent", providerMessageId: `msg-${sent.length}` };
  },
};

describe("notification outbox", () => {
  it("QA-016: a provider outage keeps the enquiry, retries with backoff and escalates when exhausted", async () => {
    const e = await create(talentInput());
    setEmailProviderForTests(failing);
    const r1 = await processOutboxBatch(10);
    expect(r1.retried).toBeGreaterThan(0);
    expect(await db.enquiry.count({ where: { id: e.id } })).toBe(1);
    const ack = await db.outboxMessage.findFirstOrThrow({ where: { enquiryId: e.id, type: "enquiry.acknowledgement" } });
    expect(ack.status).toBe("FAILED");
    expect(ack.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());

    // Exhaust retries.
    await db.outboxMessage.updateMany({ where: { id: ack.id }, data: { attempts: 5, nextAttemptAt: new Date(0) } });
    await processOutboxBatch(10);
    const dead = await db.outboxMessage.findUniqueOrThrow({ where: { id: ack.id } });
    expect(dead.status).toBe("DEAD");
    expect((dead.payload as Record<string, unknown>).to).toBeUndefined(); // recipient scrubbed
    expect(await db.outboxMessage.count({ where: { type: "ops.delivery_failure" } })).toBe(1);
    expect(await db.enquiryActivity.count({ where: { enquiryId: e.id, type: "notification_failed" } })).toBe(1);
  });

  it("delivers once, logs only hashed recipients and minimises payloads", async () => {
    sent.length = 0;
    await create(talentInput());
    setEmailProviderForTests(working);
    await processOutboxBatch(10);
    await processOutboxBatch(10); // nothing left; no double send
    expect(sent.filter((t) => t === "asha@example.com")).toHaveLength(1);
    const logs = await db.notificationLog.findMany();
    expect(logs.every((l) => l.recipientHash && !l.recipientHash.includes("@"))).toBe(true);
    const ack = await db.outboxMessage.findFirstOrThrow({ where: { type: "enquiry.acknowledgement" } });
    expect(ack.status).toBe("SENT");
    expect(JSON.stringify(ack.payload)).not.toContain("asha@example.com");
  });

  it("QA-021: marketing opt-out is recorded in the ledger and enforced at send time", async () => {
    const e = await create(payrollInput()); // opted in at submission
    await db.outboxMessage.create({ data: { type: "marketing.newsletter", idempotencyKey: "mk1", payload: { to: "ravi@example.com", contactId: e.contactId } } });
    const res = await preferencesPOST(
      new Request("http://localhost:3000/api/v1/privacy/preferences", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-forwarded-for": "10.9.9.9" },
        body: JSON.stringify({ email: "RAVI@example.com", action: "withdraw_marketing" }),
      }),
    );
    expect(res.status).toBe(200);
    const latest = await db.consentRecord.findFirstOrThrow({ where: { contactId: e.contactId, purpose: "MARKETING" }, orderBy: { capturedAt: "desc" } });
    expect(latest.granted).toBe(false);
    const mk = await db.outboxMessage.findUniqueOrThrow({ where: { idempotencyKey: "mk1" } });
    expect(mk.status).toBe("SKIPPED");
    // Unknown emails get the same neutral response (no enumeration).
    await expect(withdrawMarketing("nobody@example.com")).resolves.toBeUndefined();
  });
});

describe("privacy requests", () => {
  it("QA-029: creates a tracked request with a reference and due date, linked to the contact", async () => {
    await create(talentInput());
    const r = await createPrivacyRequest(
      { type: "ACCESS", fullName: "Asha Rao", email: "asha@example.com", details: "Please share what you hold about me.", declaration: true },
      { key: "privacykey000000000001", hash: "h" },
    );
    const row = await db.privacyRequest.findUniqueOrThrow({ where: { reference: r.reference } });
    expect(row.contactId).not.toBeNull();
    expect(row.status).toBe("RECEIVED");
    expect(row.dueAt!.getTime()).toBeGreaterThan(Date.now());
    expect(await db.outboxMessage.count({ where: { type: "privacy.internal_alert" } })).toBe(1);
  });
});

describe("webhooks and rate limits", () => {
  const secret = "whsec_test_secret_value";
  const body = JSON.stringify({ type: "delivered", providerMessageId: "m1" });
  const headers = (sig: string, id = "evt_1") => new Headers({ "x-sania-signature": sig, "x-sania-event-id": id });

  it("QA-026: rejects bad signatures, stale timestamps and replays", async () => {
    const now = Math.floor(Date.now() / 1000);
    expect(await verifyAndRecordWebhook("email", secret, headers(signWebhook("wrong", body, now)), body)).toMatchObject({ ok: false, reason: "bad_signature" });
    expect(await verifyAndRecordWebhook("email", secret, headers(signWebhook(secret, body, now - 3600)), body)).toMatchObject({ ok: false, reason: "stale" });
    expect(await verifyAndRecordWebhook("email", secret, headers(signWebhook(secret, body, now)), body)).toMatchObject({ ok: true });
    expect(await verifyAndRecordWebhook("email", secret, headers(signWebhook(secret, body, now)), body)).toMatchObject({ ok: false, reason: "replay", status: 409 });
  });

  it("counts within a shared window and resets after it", async () => {
    for (let i = 0; i < 3; i++) expect((await rateLimit("t:key", 3, 60)).allowed).toBe(true);
    expect((await rateLimit("t:key", 3, 60)).allowed).toBe(false);
    await db.rateLimit.update({ where: { key: "t:key" }, data: { lastRequest: BigInt(Date.now() - 120_000) } });
    expect((await rateLimit("t:key", 3, 60)).allowed).toBe(true);
  });
});
