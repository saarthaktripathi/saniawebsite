"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth/session";
import { scopedEnquiryWhere } from "@/lib/auth/authorize";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { aiEnabled, suggestForEnquiry } from "@/lib/ai/service";
import { rateLimit } from "@/lib/security/rate-limit";
import { logger } from "@/lib/logging/logger";

export async function requestAiSuggestionAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("ai.use");
  if (!aiEnabled()) return { ok: false, message: "AI assistance is disabled." };
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return { ok: false, message: "Invalid enquiry." };
  const where = scopedEnquiryWhere(actor, { id: id.data });
  const e = where ? await db.enquiry.findFirst({ where, select: { id: true, categoryKey: true, details: true, restricted: true } }) : null;
  if (!e) return { ok: false, message: "Enquiry not found." };
  // Restricted (payroll/privacy) records are never sent to an external AI provider.
  if (e.restricted) return { ok: false, message: "AI assistance is not available for restricted records." };
  const limit = await rateLimit(`ai:${actor.id}`, 20, 3600);
  if (!limit.allowed) return { ok: false, message: "AI request limit reached. Try again later." };
  try {
    const { suggestion, model } = await suggestForEnquiry({ formKey: e.categoryKey, details: e.details as Record<string, unknown> });
    await db.aiRecommendation.create({ data: { enquiryId: e.id, kind: "classification_summary", provider: "anthropic", model, output: suggestion } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "ai.suggestion", targetType: "enquiry", targetId: e.id, metadata: { model } });
    revalidatePath(`/admin/enquiries/${e.id}`);
    return { ok: true, message: "Suggestion added for review." };
  } catch (err) {
    logger.error("ai.suggestion_failed", { err });
    return { ok: false, message: "The suggestion could not be generated." };
  }
}

export async function reviewAiSuggestionAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("ai.use");
  const p = z.object({ recId: z.uuid(), id: z.uuid(), decision: z.enum(["ACCEPTED", "REJECTED"]) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, message: "Invalid request." };
  const where = scopedEnquiryWhere(actor, { id: p.data.id });
  if (!where || !(await db.enquiry.findFirst({ where, select: { id: true } }))) return { ok: false, message: "Enquiry not found." };
  await db.aiRecommendation.updateMany({ where: { id: p.data.recId, enquiryId: p.data.id, status: "PROPOSED" }, data: { status: p.data.decision, reviewedById: actor.id, reviewedAt: new Date() } });
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "ai.review", targetType: "ai_recommendation", targetId: p.data.recId, metadata: { decision: p.data.decision } });
  revalidatePath(`/admin/enquiries/${p.data.id}`);
  return { ok: true, message: "Review recorded. No enquiry fields were changed." };
}
