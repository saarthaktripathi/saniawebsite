import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import { RESTRICTED_DEPARTMENTS } from "@/config/departments";
import type { Actor } from "./session";

/**
 * Resource-level authorization for enquiries, enforced in every query (never in the UI only).
 *
 * - `enquiry.read.all`: all non-restricted departments.
 * - `enquiry.read`: only departments the actor is a member of.
 * - Restricted departments (payroll, privacy) additionally need `enquiry.read.restricted` AND
 *   membership of that department — even `enquiry.read.all` does not include them.
 *
 * Returns a Prisma where-clause; `null` means "no access at all".
 */
export function enquiryScope(actor: Actor): Prisma.EnquiryWhereInput | null {
  const restrictedAllowed = actor.permissions.has("enquiry.read.restricted")
    ? actor.departments.filter((d) => (RESTRICTED_DEPARTMENTS as string[]).includes(d))
    : [];
  const clauses: Prisma.EnquiryWhereInput[] = [];
  if (actor.permissions.has("enquiry.read.all")) {
    clauses.push({ restricted: false });
  } else if (actor.permissions.has("enquiry.read")) {
    const own = actor.departments.filter((d) => !(RESTRICTED_DEPARTMENTS as string[]).includes(d));
    if (own.length) clauses.push({ restricted: false, departmentKey: { in: own } });
  }
  if (restrictedAllowed.length) clauses.push({ restricted: true, departmentKey: { in: restrictedAllowed } });
  if (!clauses.length) return null;
  return clauses.length === 1 ? clauses[0]! : { OR: clauses };
}

/** Combines the actor's scope with a filter; returns null if the actor has no access. */
export function scopedEnquiryWhere(actor: Actor, filter: Prisma.EnquiryWhereInput = {}): Prisma.EnquiryWhereInput | null {
  const scope = enquiryScope(actor);
  return scope ? { AND: [scope, filter] } : null;
}

/**
 * Phase C tenant isolation: an external user may act on an organization's records only through
 * an explicit membership, and payroll data requires the dedicated payroll role (QA-022/023).
 */
export function organizationScope(userId: string, opts: { payroll?: boolean } = {}): Prisma.OrganizationWhereInput {
  return {
    memberships: {
      some: { userId, ...(opts.payroll ? { role: "ORG_PAYROLL_VIEWER" as const } : {}) },
    },
  };
}
