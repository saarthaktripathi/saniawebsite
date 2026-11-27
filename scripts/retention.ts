/**
 * Data-retention maintenance (run daily). Periods come from system settings and must be
 * confirmed by legal review before production use (docs/security.md#retention).
 * - Deletes expired idempotency records, old rate-limit counters and webhook ids.
 * - Erases contact details on enquiries closed longer than `retention.closedEnquiryDays`.
 */
import "dotenv/config";
import { db } from "@/lib/database/client";
import { getSetting } from "@/lib/settings";

async function main() {
  const now = Date.now();
  const days = await getSetting(db, "retention.closedEnquiryDays");
  const cutoff = new Date(now - days * 86_400_000);
  const idem = await db.idempotencyRecord.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const rl = await db.rateLimit.deleteMany({ where: { lastRequest: { lt: BigInt(now - 7 * 86_400_000) } } });
  const hooks = await db.webhookEvent.deleteMany({ where: { receivedAt: { lt: new Date(now - 90 * 86_400_000) } } });
  const stale = await db.contact.findMany({
    where: { erasedAt: null, enquiries: { every: { closedAt: { lt: cutoff } } }, NOT: { enquiries: { none: {} } } },
    select: { id: true },
    take: 1000,
  });
  for (const c of stale) {
    await db.$transaction([
      db.contact.update({ where: { id: c.id }, data: { fullName: "[erased]", email: `erased+${c.id}@invalid`, phone: null, erasedAt: new Date() } }),
      db.enquiry.updateMany({ where: { contactId: c.id }, data: { details: { erased: true, reason: "retention" } } }),
    ]);
  }
  await db.auditLog.create({ data: { action: "maintenance.retention", actorRoles: ["SYSTEM"], metadata: { idempotency: idem.count, rateLimits: rl.count, webhooks: hooks.count, contactsErased: stale.length } } });
  console.log(JSON.stringify({ idempotency: idem.count, rateLimits: rl.count, webhooks: hooks.count, contactsErased: stale.length }));
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
