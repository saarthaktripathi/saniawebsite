import { z } from "zod";
import { env } from "@/lib/env";
import { apiError, apiJson } from "@/lib/api/http";
import { db } from "@/lib/database/client";
import { verifyAndRecordWebhook } from "@/lib/security/webhook";
import { logger } from "@/lib/logging/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const eventSchema = z.object({
  type: z.enum(["delivered", "bounced", "complained", "deferred"]),
  providerMessageId: z.string().max(300),
});

/**
 * POST /api/v1/webhooks/email — delivery-status events from the email provider.
 * HMAC signature + timestamp tolerance + event-id replay protection (QA-026).
 */
export async function POST(req: Request) {
  const secret = env().WEBHOOK_SECRET_EMAIL;
  if (!secret) return apiError(404, "not_found", "Not configured.");
  const raw = await req.text();
  if (raw.length > 64 * 1024) return apiError(413, "payload_too_large", "Too large.");
  const verdict = await verifyAndRecordWebhook("email", secret, req.headers, raw);
  if (!verdict.ok) {
    logger.warn("webhook.rejected", { provider: "email", status: verdict.reason });
    return apiError(verdict.status, verdict.status === 409 ? "idempotency_conflict" : "unauthorized", verdict.reason);
  }
  const parsed = eventSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) return apiError(422, "validation_failed", "Unrecognised event.");
  const log = await db.notificationLog.findFirst({ where: { providerMessageId: parsed.data.providerMessageId }, select: { outboxId: true } });
  if (log) {
    await db.notificationLog.create({ data: { outboxId: log.outboxId, channel: "email", provider: "webhook", outcome: parsed.data.type } });
  }
  await db.webhookEvent.updateMany({ where: { provider: "email", eventId: verdict.eventId }, data: { status: "PROCESSED", processedAt: new Date() } });
  return apiJson({ received: true });
}
