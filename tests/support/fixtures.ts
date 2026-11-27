import { db } from "@/lib/database/client";
import { permissionsFor, type RoleKey } from "@/config/permissions";
import type { Actor } from "@/lib/auth/session";
import { setEmailProviderForTests } from "@/lib/notifications/providers";

export const CTX = { requestId: "test-request-0001", ipHash: "iphash" };

/** Clears transactional data between tests; reference data from the seed is kept. */
export async function resetData() {
  setEmailProviderForTests(null);
  // Reference data (departments, categories, roles, platforms) must survive: owners are cleared
  // first and users are deleted without CASCADE so nothing seeded is truncated transitively.
  await db.department.updateMany({ data: { primaryOwnerId: null, backupOwnerId: null, active: true, slaHours: null } });
  await db.$executeRawUnsafe(`TRUNCATE enquiry, contact, organization, organization_membership, consent_record, outbox_message, notification_log,
    idempotency_record, "rateLimit", webhook_event, privacy_request, audit_log, partnership_application, partnership, department_member,
    session, account, "twoFactor", user_role RESTART IDENTITY CASCADE`);
  await db.user.deleteMany();
}

let n = 0;
export async function makeUser(roles: RoleKey[], departments: string[] = []): Promise<Actor> {
  const id = `user${++n}${Date.now()}`;
  await db.user.create({ data: { id, name: `User ${n}`, email: `${id}@example.test`, emailVerified: true } });
  if (roles.length) await db.userRole.createMany({ data: roles.map((roleKey) => ({ userId: id, roleKey })) });
  for (const d of departments) await db.departmentMember.create({ data: { departmentKey: d, userId: id } });
  return { id, email: `${id}@example.test`, name: `User ${n}`, roles, permissions: permissionsFor(roles), departments, twoFactorEnabled: true };
}

export function talentInput(overrides: Record<string, unknown> = {}) {
  return {
    formKey: "talent-solutions",
    fullName: "Asha Rao",
    email: "asha@example.com",
    phone: "9876543210",
    organization: "Acme Pvt Ltd",
    city: "Bengaluru",
    details: { jobTitle: "Supervisor", vacancies: "3", salaryRange: "₹25,001 – ₹40,000", workLocation: "Bengaluru", joiningDate: "2099-01-15" },
    noticeAcknowledged: true,
    marketingOptIn: false,
    sourcePath: "/enquiry/talent-solutions",
    ...overrides,
  };
}

export function payrollInput() {
  return {
    formKey: "payroll-solutions",
    fullName: "Ravi Kumar",
    email: "ravi@example.com",
    phone: "+91 91234 56789",
    organization: "Beta Logistics",
    city: "Hyderabad",
    details: { workforceCount: "51–200", arrangement: "A mix of both", operatingState: "Telangana", startPeriod: "1–3 months" },
    noticeAcknowledged: true,
    marketingOptIn: true,
    sourcePath: "/enquiry/payroll-solutions",
  };
}

export function franchiseInput() {
  return {
    formKey: "job-mitra-franchise",
    fullName: "Meena Devi",
    email: "meena@example.com",
    phone: "9000012345",
    city: "Mysuru",
    details: { hubLocation: "Mysuru", premises: "Rented premises available", businessExperience: "Six years in retail.", partnershipObjectives: "Help local job seekers." },
    noticeAcknowledged: true,
    marketingOptIn: false,
    sourcePath: "/enquiry/partners/job-mitra-franchise",
  };
}

let k = 0;
export function post(body: unknown, opts: { key?: string; origin?: string; ip?: string } = {}) {
  return new Request("http://localhost:3000/api/v1/enquiries", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: opts.origin ?? "http://localhost:3000",
      "idempotency-key": opts.key ?? `testkey${Date.now()}${++k}abcdefgh`,
      "x-forwarded-for": opts.ip ?? `10.0.${k % 250}.${(k * 7) % 250}`,
    },
    body: JSON.stringify(body),
  });
}
