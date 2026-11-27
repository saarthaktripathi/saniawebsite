import { describe, expect, it } from "vitest";
import { hasPermission, permissionsFor, isSensitiveContentPath, ROLES, type RoleKey } from "@/config/permissions";
import { enquiryScope } from "@/lib/auth/authorize";
import type { Actor } from "@/lib/auth/session";

function actor(roles: RoleKey[], departments: string[] = []): Actor {
  return { id: "u1", email: "u@x", name: "U", roles, permissions: permissionsFor(roles), departments, twoFactorEnabled: true };
}

describe("role-based permissions", () => {
  it("defines the nine required roles", () => {
    expect(Object.keys(ROLES).sort()).toEqual(
      ["ADMIN", "AUDITOR", "CONTENT_MANAGER", "OPERATIONS_MANAGER", "PARTNERSHIPS_MANAGER", "PAYROLL_MANAGER", "RECRUITMENT_MANAGER", "SUPER_ADMIN", "SUPPORT_AGENT"].sort(),
    );
  });

  it("is deny-by-default for unknown roles", () => {
    expect(permissionsFor(["HACKER"]).size).toBe(0);
    expect(hasPermission([], "dashboard.view")).toBe(false);
  });

  it("content managers have no CRM or payroll access", () => {
    const p = permissionsFor(["CONTENT_MANAGER"]);
    expect(p.has("enquiry.read")).toBe(false);
    expect(p.has("enquiry.read.restricted")).toBe(false);
    expect(p.has("content.publish")).toBe(false);
  });

  it("payroll staff do not receive candidate/recruitment management by default", () => {
    const p = permissionsFor(["PAYROLL_MANAGER"]);
    expect(p.has("enquiry.read.all")).toBe(false);
    expect(p.has("enquiry.referral")).toBe(false);
    expect(p.has("partnership.review")).toBe(false);
  });

  it("only Super Admin can grant Super Admin; Admin cannot read payroll", () => {
    expect(hasPermission(["ADMIN"], "roles.assign.super")).toBe(false);
    expect(hasPermission(["ADMIN"], "enquiry.read.restricted")).toBe(false);
    expect(hasPermission(["SUPER_ADMIN"], "roles.assign.super")).toBe(true);
  });

  it("auditor is read-only", () => {
    const p = permissionsFor(["AUDITOR"]);
    for (const w of ["enquiry.update", "enquiry.assign", "content.edit", "users.manage", "settings.manage"] as const) expect(p.has(w)).toBe(false);
  });

  it("flags legal and corporate-fact pages as sensitive", () => {
    expect(isSensitiveContentPath("/privacy/candidates")).toBe(true);
    expect(isSensitiveContentPath("/corporate-information")).toBe(true);
    expect(isSensitiveContentPath("/verticals/job-mitra")).toBe(false);
  });
});

describe("enquiry scope (resource-level authorization)", () => {
  it("gives no access without enquiry permissions", () => {
    expect(enquiryScope(actor(["CONTENT_MANAGER"]))).toBeNull();
  });

  it("limits department staff to their own non-restricted queues", () => {
    expect(enquiryScope(actor(["SUPPORT_AGENT"], ["customer-support"]))).toEqual({ restricted: false, departmentKey: { in: ["customer-support"] } });
    expect(enquiryScope(actor(["SUPPORT_AGENT"], []))).toBeNull();
  });

  it("never exposes restricted queues through read.all", () => {
    expect(enquiryScope(actor(["OPERATIONS_MANAGER"], ["payroll-finance"]))).toEqual({ restricted: false });
    expect(enquiryScope(actor(["SUPER_ADMIN"], []))).toEqual({ restricted: false });
  });

  it("payroll managers see payroll only as members of the payroll queue", () => {
    expect(enquiryScope(actor(["PAYROLL_MANAGER"], ["payroll-finance"]))).toEqual({ restricted: true, departmentKey: { in: ["payroll-finance"] } });
    expect(enquiryScope(actor(["PAYROLL_MANAGER"], []))).toBeNull();
  });
});
