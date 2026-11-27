"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth/session";
import {
  AccessDenied,
  InvalidTransition,
  addNote,
  assignEnquiry,
  createReferral,
  moveApplication,
  requestHandoff,
  respondHandoff,
  updateEnquiry,
} from "@/lib/crm/admin-service";
import { isVerticalKey } from "@/content/verticals";
import { logger } from "@/lib/logging/logger";

const STATUSES = ["NEW", "ASSIGNED", "IN_REVIEW", "CONTACTED", "QUALIFIED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"] as const;
const PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
const APP_STATUSES = ["UNDER_REVIEW", "DUE_DILIGENCE", "AGREEMENT_PENDING", "APPROVED", "DECLINED", "WITHDRAWN"] as const;
const uuid = z.uuid();

async function run(path: string, fn: () => Promise<void>, ok: string): Promise<ActionResult> {
  try {
    await fn();
    revalidatePath(path);
    return { ok: true, message: ok };
  } catch (err) {
    if (err instanceof AccessDenied) return { ok: false, message: "You do not have permission for this action." };
    if (err instanceof InvalidTransition) return { ok: false, message: err.message };
    logger.error("admin.enquiry_action_failed", { err });
    return { ok: false, message: "The change could not be saved. Please try again." };
  }
}

export async function updateEnquiryAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("enquiry.update");
  const parsed = z
    .object({
      id: uuid,
      status: z.enum(STATUSES),
      priority: z.enum(PRIORITIES),
      followUpAt: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    })
    .safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Invalid values." };
  const d = parsed.data;
  return run(`/admin/enquiries/${d.id}`, () => updateEnquiry(actor, ctx, d.id, { status: d.status, priority: d.priority, followUpAt: d.followUpAt ? new Date(`${d.followUpAt}T09:00:00+05:30`) : null }), "Enquiry updated.");
}

export async function addNoteAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("enquiry.update");
  const parsed = z.object({ id: uuid, body: z.string().trim().min(2).max(4000) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Write a note (2–4000 characters)." };
  return run(`/admin/enquiries/${parsed.data.id}`, () => addNote(actor, ctx, parsed.data.id, parsed.data.body), "Note added.");
}

export async function assignAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("enquiry.assign");
  const parsed = z.object({ id: uuid, assigneeId: z.string().max(64) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Invalid assignee." };
  return run(`/admin/enquiries/${parsed.data.id}`, () => assignEnquiry(actor, ctx, parsed.data.id, parsed.data.assigneeId || null), "Assignment saved.");
}

export async function handoffAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("enquiry.assign");
  const parsed = z.object({ id: uuid, toDepartment: z.string().min(2).max(64), reason: z.string().trim().min(5).max(500) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Choose a department and give a reason (5+ characters)." };
  return run(`/admin/enquiries/${parsed.data.id}`, () => requestHandoff(actor, ctx, parsed.data.id, parsed.data.toDepartment, parsed.data.reason), "Handoff requested. The receiving team must accept it.");
}

export async function respondHandoffAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("enquiry.assign");
  const parsed = z.object({ assignmentId: uuid, enquiryId: uuid, decision: z.enum(["accept", "reject"]) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  return run(`/admin/enquiries/${parsed.data.enquiryId}`, () => respondHandoff(actor, ctx, parsed.data.assignmentId, parsed.data.decision === "accept"), parsed.data.decision === "accept" ? "Handoff accepted." : "Handoff rejected.");
}

export async function referralAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("enquiry.referral");
  const parsed = z.object({ id: uuid, target: z.string(), note: z.string().trim().max(1000), consent: z.literal("on").optional() }).safeParse(Object.fromEntries(fd));
  if (!parsed.success || !isVerticalKey(parsed.data.target)) return { ok: false, message: "Choose a vertical." };
  const { id, target, note, consent } = parsed.data;
  return run(`/admin/enquiries/${id}`, async () => void (await createReferral(actor, ctx, id, target, consent === "on", note)), "Referral created as a separate enquiry in the target queue.");
}

export async function applicationAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("partnership.review");
  const parsed = z.object({ id: uuid, next: z.enum(APP_STATUSES), note: z.string().trim().max(2000) }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: "Choose the next stage." };
  return run(`/admin/enquiries/${parsed.data.id}`, () => moveApplication(actor, ctx, parsed.data.id, parsed.data.next, parsed.data.note), "Application stage updated.");
}
