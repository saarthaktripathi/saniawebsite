import "server-only";
import { db } from "@/lib/database/client";
import type { EnquiryPriority, EnquiryStatus, Prisma, ApplicationStatus } from "@/lib/generated/prisma/client";
import type { Actor } from "@/lib/auth/session";
import { scopedEnquiryWhere } from "@/lib/auth/authorize";
import { recordAudit } from "@/lib/audit";
import type { RequestContext } from "@/lib/security/request";
import { FORMS, FORMS_BY_KEY } from "@/config/forms";
import { verticals } from "@/config/verticals";
import type { VerticalKey } from "@/content/types";
import { newEnquiryReference } from "./reference";
import { resolveRouting } from "./routing";

export class AccessDenied extends Error {}
export class InvalidTransition extends Error {}

const PAGE_SIZE = 25;

export interface EnquiryFilters {
  q?: string;
  status?: string;
  department?: string;
  category?: string;
  routing?: string;
  city?: string;
  assigned?: "me" | "none";
  from?: string;
  to?: string;
}

function filterWhere(f: EnquiryFilters, actor: Actor): Prisma.EnquiryWhereInput {
  const w: Prisma.EnquiryWhereInput = {};
  if (f.q) {
    const q = f.q.trim().slice(0, 100);
    w.OR = [
      { reference: { equals: q.toUpperCase() } },
      { contact: { email: { contains: q.toLowerCase() } } },
      { contact: { fullName: { contains: q, mode: "insensitive" } } },
      { organization: { name: { contains: q, mode: "insensitive" } } },
    ];
  }
  if (f.status) w.status = f.status as EnquiryStatus;
  if (f.department) w.departmentKey = f.department;
  if (f.category) w.categoryKey = f.category;
  if (f.routing === "FALLBACK" || f.routing === "ROUTED") w.routingState = f.routing;
  if (f.city) w.city = { contains: f.city, mode: "insensitive" };
  if (f.assigned === "me") w.assigneeId = actor.id;
  if (f.assigned === "none") w.assigneeId = null;
  if (f.from || f.to) {
    w.submittedAt = {
      ...(f.from && !Number.isNaN(Date.parse(f.from)) ? { gte: new Date(f.from) } : {}),
      ...(f.to && !Number.isNaN(Date.parse(f.to)) ? { lte: new Date(`${f.to}T23:59:59Z`) } : {}),
    };
  }
  return w;
}

export async function listEnquiries(actor: Actor, f: EnquiryFilters, page = 1) {
  const where = scopedEnquiryWhere(actor, filterWhere(f, actor));
  if (!where) return { rows: [], total: 0, pages: 0 };
  const [rows, total] = await Promise.all([
    db.enquiry.findMany({
      where,
      orderBy: { submittedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        reference: true,
        categoryKey: true,
        status: true,
        priority: true,
        departmentKey: true,
        routingState: true,
        restricted: true,
        city: true,
        submittedAt: true,
        followUpAt: true,
        possibleDuplicateOfId: true,
        contact: { select: { fullName: true } },
        organization: { select: { name: true } },
        assignee: { select: { name: true } },
      },
    }),
    db.enquiry.count({ where }),
  ]);
  return { rows, total, pages: Math.ceil(total / PAGE_SIZE) };
}

/** Loads one enquiry within the actor's scope; out-of-scope access is audited and denied. */
export async function getEnquiryForActor(actor: Actor, id: string, ctx: RequestContext) {
  const where = scopedEnquiryWhere(actor, { id });
  const row = where
    ? await db.enquiry.findFirst({
        where,
        include: {
          contact: true,
          organization: true,
          assignee: { select: { id: true, name: true } },
          notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
          activities: { orderBy: { createdAt: "desc" }, take: 100, include: { actor: { select: { name: true } } } },
          assignments: { orderBy: { createdAt: "desc" } },
          consents: { orderBy: { capturedAt: "desc" } },
          application: true,
          opportunity: true,
          referrals: { select: { id: true, reference: true, departmentKey: true } },
          referredFrom: { select: { id: true, reference: true } },
          aiRecommendations: { orderBy: { createdAt: "desc" } },
        },
      })
    : null;
  if (!row) {
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.read", targetType: "enquiry", targetId: id, outcome: "DENIED" });
    return null;
  }
  // Reads of restricted (payroll/privacy) records are logged as sensitive-data access.
  if (row.restricted) await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.read.restricted", targetType: "enquiry", targetId: id });
  return row;
}

async function assertInScope(actor: Actor, id: string, ctx: RequestContext) {
  const where = scopedEnquiryWhere(actor, { id });
  const found = where ? await db.enquiry.findFirst({ where, select: { id: true, status: true, departmentKey: true, assigneeId: true, contactId: true, verticalKey: true, reference: true } }) : null;
  if (!found) {
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.write", targetType: "enquiry", targetId: id, outcome: "DENIED" });
    throw new AccessDenied();
  }
  return found;
}

const CLOSED: EnquiryStatus[] = ["RESOLVED", "CLOSED", "REJECTED"];

export async function updateEnquiry(
  actor: Actor,
  ctx: RequestContext,
  id: string,
  patch: { status?: EnquiryStatus; priority?: EnquiryPriority; followUpAt?: Date | null },
) {
  const e = await assertInScope(actor, id, ctx);
  await db.$transaction(async (tx) => {
    await tx.enquiry.update({
      where: { id },
      data: {
        ...patch,
        ...(patch.status ? { closedAt: CLOSED.includes(patch.status) ? new Date() : null } : {}),
      },
    });
    await tx.enquiryActivity.create({ data: { enquiryId: id, actorId: actor.id, type: "updated", data: { from: e.status, ...JSON.parse(JSON.stringify(patch)) } } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.update", targetType: "enquiry", targetId: id, metadata: { fields: Object.keys(patch) } }, tx);
  });
}

export async function addNote(actor: Actor, ctx: RequestContext, id: string, body: string) {
  await assertInScope(actor, id, ctx);
  await db.$transaction(async (tx) => {
    await tx.enquiryNote.create({ data: { enquiryId: id, authorId: actor.id, body } });
    await tx.enquiryActivity.create({ data: { enquiryId: id, actorId: actor.id, type: "note_added" } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.note", targetType: "enquiry", targetId: id }, tx);
  });
}

/** Assign to a staff member who belongs to the enquiry's department. */
export async function assignEnquiry(actor: Actor, ctx: RequestContext, id: string, assigneeId: string | null) {
  const e = await assertInScope(actor, id, ctx);
  if (assigneeId) {
    const member = await db.departmentMember.findUnique({ where: { departmentKey_userId: { departmentKey: e.departmentKey, userId: assigneeId } }, select: { user: { select: { isActive: true } } } });
    if (!member?.user.isActive) throw new InvalidTransition("Assignee must be an active member of this department.");
  }
  await db.$transaction(async (tx) => {
    await tx.enquiry.update({ where: { id }, data: { assigneeId, ...(assigneeId && e.status === "NEW" ? { status: "ASSIGNED" } : {}) } });
    await tx.enquiryActivity.create({ data: { enquiryId: id, actorId: actor.id, type: "assigned", data: { assigneeId } } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.assign", targetType: "enquiry", targetId: id }, tx);
  });
}

/** Proposes a transfer to another department; the receiving team must accept (V3-067). */
export async function requestHandoff(actor: Actor, ctx: RequestContext, id: string, toDepartment: string, reason: string) {
  const e = await assertInScope(actor, id, ctx);
  if (toDepartment === e.departmentKey) throw new InvalidTransition("Choose a different department.");
  const dept = await db.department.findUnique({ where: { key: toDepartment }, select: { key: true } });
  if (!dept) throw new InvalidTransition("Unknown department.");
  await db.$transaction(async (tx) => {
    await tx.enquiryAssignment.create({ data: { enquiryId: id, fromDepartment: e.departmentKey, toDepartment, assignedById: actor.id, reason } });
    await tx.enquiryActivity.create({ data: { enquiryId: id, actorId: actor.id, type: "handoff_requested", data: { toDepartment } } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.handoff.request", targetType: "enquiry", targetId: id, metadata: { toDepartment } }, tx);
  });
}

/** Accept/reject a pending handoff. Only members of the receiving department (or read.all holders) may respond. */
export async function respondHandoff(actor: Actor, ctx: RequestContext, assignmentId: string, accept: boolean) {
  const a = await db.enquiryAssignment.findUnique({ where: { id: assignmentId }, include: { enquiry: { select: { id: true } } } });
  if (!a || a.state !== "PENDING") throw new InvalidTransition("This handoff is no longer pending.");
  const receiving = actor.departments.includes(a.toDepartment) || actor.permissions.has("enquiry.read.all");
  if (!receiving || !actor.permissions.has("enquiry.assign")) {
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.handoff.respond", targetType: "enquiry_assignment", targetId: assignmentId, outcome: "DENIED" });
    throw new AccessDenied();
  }
  await db.$transaction(async (tx) => {
    await tx.enquiryAssignment.update({ where: { id: assignmentId }, data: { state: accept ? "ACCEPTED" : "REJECTED", respondedById: actor.id, respondedAt: new Date() } });
    if (accept) {
      const routing = await resolveRouting(tx, a.toDepartment);
      await tx.enquiry.update({
        where: { id: a.enquiryId },
        data: { departmentKey: a.toDepartment, restricted: routing.restricted, routingState: routing.routingState, assigneeId: null, status: "NEW" },
      });
    }
    await tx.enquiryActivity.create({ data: { enquiryId: a.enquiryId, actorId: actor.id, type: accept ? "handoff_accepted" : "handoff_rejected", data: { toDepartment: a.toDepartment } } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: accept ? "enquiry.handoff.accept" : "enquiry.handoff.reject", targetType: "enquiry", targetId: a.enquiryId }, tx);
  });
}

/**
 * Cross-vertical referral (QA-020). Creates a SEPARATE enquiry in the target vertical's queue,
 * linked to the source and to the same contact. Category-specific details are NOT copied; the
 * referrer must confirm the client agreed to be contacted about the related service.
 */
export async function createReferral(actor: Actor, ctx: RequestContext, id: string, target: VerticalKey, consentConfirmed: boolean, note: string) {
  if (!consentConfirmed) throw new InvalidTransition("Confirm the client agreed to be contacted about the related service.");
  const src = await assertInScope(actor, id, ctx);
  const form = FORMS.find((f) => f.vertical === target && f.kind === "service") ?? FORMS.find((f) => f.vertical === target);
  if (!form) throw new InvalidTransition("No enquiry category exists for that vertical.");
  return db.$transaction(async (tx) => {
    const routing = await resolveRouting(tx, verticals[target].department);
    const reference = newEnquiryReference(form.key);
    const created = await tx.enquiry.create({
      data: {
        reference,
        categoryKey: form.key,
        departmentKey: routing.departmentKey,
        routingState: routing.routingState,
        restricted: routing.restricted,
        contactId: src.contactId,
        verticalKey: target,
        details: { referralNote: note.slice(0, 1000) },
        sourcePath: "internal:referral",
        contentHash: `referral:${src.id}:${target}`,
        referredFromId: src.id,
      },
      select: { id: true, reference: true },
    });
    await tx.enquiryActivity.createMany({
      data: [
        { enquiryId: src.id, actorId: actor.id, type: "referral_created", data: { to: target, reference: created.reference } },
        { enquiryId: created.id, actorId: actor.id, type: "created_from_referral", data: { from: src.reference, consentConfirmed: true } },
      ],
    });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.referral", targetType: "enquiry", targetId: src.id, metadata: { target, newEnquiry: created.id } }, tx);
    return created;
  });
}

const REVIEW_FLOW: ApplicationStatus[] = ["SUBMITTED", "UNDER_REVIEW", "DUE_DILIGENCE", "AGREEMENT_PENDING"];

/**
 * Partnership application review. Review stages move forward one step at a time; APPROVED is
 * reachable only from AGREEMENT_PENDING, by a holder of `partnership.decide`, with a recorded
 * note (QA-019: never automatic).
 */
export async function moveApplication(actor: Actor, ctx: RequestContext, enquiryId: string, next: ApplicationStatus, note: string) {
  await assertInScope(actor, enquiryId, ctx);
  const app = await db.partnershipApplication.findUnique({ where: { enquiryId } });
  if (!app) throw new InvalidTransition("No application is linked to this enquiry.");
  const isDecision = next === "APPROVED" || next === "DECLINED";
  if (isDecision && !actor.permissions.has("partnership.decide")) throw new AccessDenied();
  if (!isDecision && next !== "WITHDRAWN" && !actor.permissions.has("partnership.review")) throw new AccessDenied();
  const from = REVIEW_FLOW.indexOf(app.status);
  const to = REVIEW_FLOW.indexOf(next);
  const valid =
    (to >= 0 && from >= 0 && to === from + 1) ||
    (next === "APPROVED" && app.status === "AGREEMENT_PENDING") ||
    ((next === "DECLINED" || next === "WITHDRAWN") && from >= 0);
  if (!valid) throw new InvalidTransition(`Cannot move from ${app.status} to ${next}.`);
  if (isDecision && note.trim().length < 10) throw new InvalidTransition("Record the reason for the decision (at least 10 characters).");
  await db.$transaction(async (tx) => {
    await tx.partnershipApplication.update({
      where: { enquiryId },
      data: {
        status: next,
        reviewerId: app.reviewerId ?? actor.id,
        ...(isDecision ? { decisionById: actor.id, decisionAt: new Date(), decisionNote: note } : {}),
      },
    });
    await tx.enquiryActivity.create({ data: { enquiryId, actorId: actor.id, type: "application_status", data: { from: app.status, to: next } } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: isDecision ? "partnership.decision" : "partnership.review", targetType: "enquiry", targetId: enquiryId, metadata: { from: app.status, to: next } }, tx);
  });
}

export function categoryLabel(key: string): string {
  return FORMS_BY_KEY[key]?.title ?? key;
}
