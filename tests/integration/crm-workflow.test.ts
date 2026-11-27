import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/database/client";
import { submitEnquiry } from "@/lib/crm/enquiry-service";
import { enquirySchema } from "@/lib/validation/enquiry";
import { FORMS_BY_KEY } from "@/config/forms";
import { AccessDenied, InvalidTransition, assignEnquiry, createReferral, moveApplication, requestHandoff, respondHandoff, updateEnquiry } from "@/lib/crm/admin-service";
import { organizationScope } from "@/lib/auth/authorize";
import { CTX, franchiseInput, makeUser, resetData, talentInput } from "../support/fixtures";

beforeEach(resetData);

let seq = 0;
async function create(input: Record<string, unknown>) {
  const data = enquirySchema(FORMS_BY_KEY[input.formKey as string]!).parse(input);
  const r = await submitEnquiry(data, { idempotencyKey: `wf${Date.now()}${++seq}abcdefgh`, requestHash: `h${seq}` });
  return db.enquiry.findUniqueOrThrow({ where: { reference: r.reference } });
}

describe("CRM workflow", () => {
  it("QA-019: partnership approval requires every review stage and an authorized human decision", async () => {
    const e = await create(franchiseInput());
    const reviewer = await makeUser(["PARTNERSHIPS_MANAGER"], ["franchise-development"]);
    const support = await makeUser(["SUPPORT_AGENT"], ["franchise-development"]);
    await expect(moveApplication(reviewer, CTX, e.id, "APPROVED", "Looks good to me overall")).rejects.toBeInstanceOf(InvalidTransition);
    await expect(moveApplication(support, CTX, e.id, "UNDER_REVIEW", "")).rejects.toBeInstanceOf(AccessDenied);
    for (const s of ["UNDER_REVIEW", "DUE_DILIGENCE", "AGREEMENT_PENDING"] as const) await moveApplication(reviewer, CTX, e.id, s, "");
    await expect(moveApplication(reviewer, CTX, e.id, "APPROVED", "short")).rejects.toBeInstanceOf(InvalidTransition);
    await moveApplication(reviewer, CTX, e.id, "APPROVED", "Due diligence and agreement completed.");
    const app = await db.partnershipApplication.findUniqueOrThrow({ where: { enquiryId: e.id } });
    expect(app.status).toBe("APPROVED");
    expect(app.decisionById).toBe(reviewer.id);
    expect(await db.auditLog.count({ where: { action: "partnership.decision" } })).toBe(1);
  });

  it("QA-020: cross-vertical referral needs confirmed consent and copies no form details", async () => {
    const e = await create(talentInput());
    const rm = await makeUser(["RECRUITMENT_MANAGER"], ["recruitment"]);
    await expect(createReferral(rm, CTX, e.id, "payroll-solutions", false, "")).rejects.toBeInstanceOf(InvalidTransition);
    const ref = await createReferral(rm, CTX, e.id, "payroll-solutions", true, "Client asked about payroll support.");
    const r = await db.enquiry.findUniqueOrThrow({ where: { id: ref.id } });
    expect(r.departmentKey).toBe("payroll-finance");
    expect(r.restricted).toBe(true);
    expect(r.referredFromId).toBe(e.id);
    expect(r.details).toEqual({ referralNote: "Client asked about payroll support." });
    // The referring recruiter cannot read the restricted payroll referral.
    const { listEnquiries } = await import("@/lib/crm/admin-service");
    expect((await listEnquiries(rm, { q: r.reference })).total).toBe(0);
  });

  it("enforces department scope on updates and assignments", async () => {
    const e = await create(talentInput());
    const outsider = await makeUser(["SUPPORT_AGENT"], ["customer-support"]);
    await expect(updateEnquiry(outsider, CTX, e.id, { status: "CONTACTED" })).rejects.toBeInstanceOf(AccessDenied);
    expect(await db.auditLog.count({ where: { action: "enquiry.write", outcome: "DENIED" } })).toBe(1);

    const rm = await makeUser(["RECRUITMENT_MANAGER"], ["recruitment"]);
    await expect(assignEnquiry(rm, CTX, e.id, outsider.id)).rejects.toBeInstanceOf(InvalidTransition);
    await assignEnquiry(rm, CTX, e.id, rm.id);
    await updateEnquiry(rm, CTX, e.id, { status: "RESOLVED" });
    const after = await db.enquiry.findUniqueOrThrow({ where: { id: e.id } });
    expect(after.assigneeId).toBe(rm.id);
    expect(after.closedAt).not.toBeNull();
  });

  it("handoffs require acceptance by the receiving department", async () => {
    const e = await create(talentInput());
    const rm = await makeUser(["RECRUITMENT_MANAGER"], ["recruitment"]);
    const support = await makeUser(["SUPPORT_AGENT"], ["customer-support"]);
    const supportLead = await makeUser(["OPERATIONS_MANAGER"], ["customer-support"]);
    await requestHandoff(rm, CTX, e.id, "customer-support", "Existing client issue");
    const a = await db.enquiryAssignment.findFirstOrThrow({ where: { enquiryId: e.id } });
    await expect(respondHandoff(support, CTX, a.id, true)).rejects.toBeInstanceOf(AccessDenied); // no assign permission
    await respondHandoff(supportLead, CTX, a.id, true);
    expect((await db.enquiry.findUniqueOrThrow({ where: { id: e.id } })).departmentKey).toBe("customer-support");
  });
});

describe("tenant isolation (Phase C foundation)", () => {
  it("QA-022/QA-023: an employer user reaches only its own organization, and payroll needs the payroll role", async () => {
    const [orgA, orgB] = await Promise.all([
      db.organization.create({ data: { name: "Org A", normalizedName: "org a", type: "EMPLOYER" } }),
      db.organization.create({ data: { name: "Org B", normalizedName: "org b", type: "EMPLOYER" } }),
    ]);
    const userA = await makeUser([]);
    await db.organizationMembership.create({ data: { organizationId: orgA.id, userId: userA.id, role: "ORG_MEMBER" } });
    const visible = await db.organization.findMany({ where: organizationScope(userA.id) });
    expect(visible.map((o) => o.id)).toEqual([orgA.id]);
    expect(await db.organization.findFirst({ where: { AND: [{ id: orgB.id }, organizationScope(userA.id)] } })).toBeNull();
    expect(await db.organization.findMany({ where: organizationScope(userA.id, { payroll: true }) })).toHaveLength(0);
    await db.organizationMembership.create({ data: { organizationId: orgA.id, userId: userA.id, role: "ORG_PAYROLL_VIEWER" } });
    expect(await db.organization.findMany({ where: organizationScope(userA.id, { payroll: true }) })).toHaveLength(1);
  });

  it("never auto-links public submissions to an existing organization", async () => {
    const existing = await db.organization.create({ data: { name: "Acme Pvt Ltd", normalizedName: "acme", type: "EMPLOYER" } });
    const e = await create(talentInput());
    expect(e.organizationId).not.toBe(existing.id);
  });
});
