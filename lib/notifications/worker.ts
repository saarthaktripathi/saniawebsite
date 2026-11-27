import "server-only";
import { db } from "@/lib/database/client";
import { env } from "@/lib/env";
import type { OutboxMessage, Prisma } from "@/lib/generated/prisma/client";
import { logger } from "@/lib/logging/logger";
import { hashIdentifier } from "@/lib/security/crypto";
import { emailProvider, type EmailMessage, type SendOutcome } from "./providers";
import { renderEmail } from "./templates";

const LOCK_SECONDS = 120;

/** Exponential backoff: 1, 2, 4, 8, 16 … minutes, capped at 6 hours. */
export function backoffMs(attempts: number): number {
  return Math.min(6 * 3600_000, 60_000 * 2 ** Math.max(0, attempts - 1));
}

/** Claims due messages with SKIP LOCKED so concurrent workers never process the same row. */
async function claim(limit: number): Promise<OutboxMessage[]> {
  const ids = await db.$queryRaw<{ id: string }[]>`
    UPDATE outbox_message SET status = 'PROCESSING', "lockedUntil" = now() + make_interval(secs => ${LOCK_SECONDS})
    WHERE id IN (
      SELECT id FROM outbox_message
      WHERE (status IN ('PENDING','FAILED') AND "nextAttemptAt" <= now())
         OR (status = 'PROCESSING' AND "lockedUntil" < now())
      ORDER BY "nextAttemptAt" ASC
      LIMIT ${limit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING id`;
  if (!ids.length) return [];
  return db.outboxMessage.findMany({ where: { id: { in: ids.map((r) => r.id) } } });
}

async function recipientsFor(msg: OutboxMessage): Promise<string[]> {
  const p = msg.payload as Record<string, unknown>;
  if (msg.type.endsWith(".acknowledgement")) return typeof p.to === "string" ? [p.to] : [];
  if (msg.type.endsWith(".internal_alert")) {
    let ownerIds = Array.isArray(p.ownerIds) ? (p.ownerIds as string[]) : [];
    if (!ownerIds.length && typeof p.departmentKey === "string") {
      const dept = await db.department.findUnique({ where: { key: p.departmentKey }, select: { primaryOwnerId: true, backupOwnerId: true } });
      ownerIds = [dept?.primaryOwnerId, dept?.backupOwnerId].filter((x): x is string => Boolean(x));
    }
    const owners = ownerIds.length
      ? await db.user.findMany({ where: { id: { in: ownerIds }, isActive: true }, select: { email: true } })
      : [];
    if (owners.length) return owners.map((o) => o.email);
  }
  // Fallback alerts, delivery failures and unowned-queue alerts go to the internal ops mailbox.
  const ops = env().OPS_ALERT_EMAIL;
  return ops ? [ops] : [];
}

/** Marketing messages require a current MARKETING consent (QA-021). */
async function marketingAllowed(msg: OutboxMessage): Promise<boolean> {
  if (!msg.type.startsWith("marketing.")) return true;
  const contactId = (msg.payload as { contactId?: string }).contactId;
  if (!contactId) return false;
  const latest = await db.consentRecord.findFirst({
    where: { contactId, purpose: "MARKETING" },
    orderBy: { capturedAt: "desc" },
    select: { granted: true },
  });
  return Boolean(latest?.granted);
}

function minimisedPayload(msg: OutboxMessage): Prisma.InputJsonValue {
  // Recipient details and secret links are dropped once a message is sent or abandoned.
  const { to: _to, name: _name, url: _url, ...rest } = msg.payload as Record<string, unknown>;
  return rest as Prisma.InputJsonValue;
}

async function deliver(msg: OutboxMessage): Promise<{ outcome: SendOutcome; recipients: string[] }> {
  if (!(await marketingAllowed(msg))) return { outcome: { status: "skipped", reason: "no_marketing_consent" }, recipients: [] };
  const recipients = await recipientsFor(msg);
  if (!recipients.length) return { outcome: { status: "skipped", reason: "no_recipient_configured" }, recipients };
  const provider = emailProvider();
  let last: SendOutcome = { status: "sent" };
  for (const to of recipients) {
    const content = renderEmail(msg.type, msg.payload as Record<string, unknown>);
    const email: EmailMessage = { to, ...content };
    last = await provider.send(email);
    await db.notificationLog.create({
      data: {
        outboxId: msg.id,
        channel: "email",
        provider: provider.name,
        recipientHash: hashIdentifier(to.toLowerCase()),
        outcome: last.status,
        providerMessageId: last.status === "sent" ? last.providerMessageId : null,
        error: last.status === "failed" ? last.error : last.status === "skipped" ? last.reason : null,
      },
    });
    if (last.status !== "sent") break;
  }
  return { outcome: last, recipients };
}

async function escalateDeadMessage(msg: OutboxMessage): Promise<void> {
  if (msg.type === "ops.delivery_failure") return; // never escalate an escalation
  await db.$transaction([
    ...(msg.enquiryId
      ? [db.enquiryActivity.create({ data: { enquiryId: msg.enquiryId, type: "notification_failed", data: { type: msg.type } } })]
      : []),
    db.outboxMessage.create({
      data: {
        type: "ops.delivery_failure",
        idempotencyKey: `deadletter:${msg.id}`,
        enquiryId: msg.enquiryId,
        payload: { failedType: msg.type, outboxId: msg.id },
      },
    }),
  ]);
}

export interface BatchReport {
  claimed: number;
  sent: number;
  skipped: number;
  retried: number;
  dead: number;
}

export async function processOutboxBatch(limit = 25): Promise<BatchReport> {
  const report: BatchReport = { claimed: 0, sent: 0, skipped: 0, retried: 0, dead: 0 };
  const batch = await claim(limit);
  report.claimed = batch.length;
  for (const msg of batch) {
    const attempts = msg.attempts + 1;
    try {
      const { outcome } = await deliver(msg);
      if (outcome.status === "sent" || outcome.status === "skipped") {
        await db.outboxMessage.update({
          where: { id: msg.id },
          data: {
            status: outcome.status === "sent" ? "SENT" : "SKIPPED",
            attempts,
            sentAt: outcome.status === "sent" ? new Date() : null,
            lastError: outcome.status === "skipped" ? outcome.reason : null,
            lockedUntil: null,
            payload: minimisedPayload(msg),
          },
        });
        report[outcome.status === "sent" ? "sent" : "skipped"]++;
        continue;
      }
      const dead = !outcome.retryable || attempts >= msg.maxAttempts;
      await db.outboxMessage.update({
        where: { id: msg.id },
        data: {
          status: dead ? "DEAD" : "FAILED",
          attempts,
          lastError: outcome.error,
          lockedUntil: null,
          nextAttemptAt: new Date(Date.now() + backoffMs(attempts)),
          ...(dead ? { payload: minimisedPayload(msg) } : {}),
        },
      });
      if (dead) {
        report.dead++;
        await escalateDeadMessage(msg);
      } else report.retried++;
    } catch (err) {
      logger.error("outbox.process_error", { outboxId: msg.id, type: msg.type, err });
      await db.outboxMessage.update({
        where: { id: msg.id },
        data: { status: "FAILED", attempts, lastError: "internal_error", lockedUntil: null, nextAttemptAt: new Date(Date.now() + backoffMs(attempts)) },
      });
      report.retried++;
    }
  }
  if (report.claimed) logger.info("outbox.batch", { ...report });
  return report;
}

/** Admin "retry now" for FAILED/DEAD messages (requires notifications.retry). */
export async function requeueMessage(id: string): Promise<void> {
  await db.outboxMessage.update({
    where: { id },
    data: { status: "PENDING", nextAttemptAt: new Date(), lockedUntil: null, maxAttempts: { increment: 1 } },
  });
}
