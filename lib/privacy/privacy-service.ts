import "server-only";
import { db } from "@/lib/database/client";
import { newPrivacyReference } from "@/lib/crm/reference";
import { getSetting } from "@/lib/settings";
import { storeIdempotency, isUniqueViolation } from "@/lib/security/idempotency";
import type { PrivacyRequestInput } from "@/lib/validation/privacy";
import { normalizePhone } from "@/lib/validation/common";
import { logger } from "@/lib/logging/logger";

/**
 * Creates a tracked privacy/grievance request (V3-069, QA-029). Identity is verified by staff
 * before any data is disclosed, corrected or erased; the public response never reveals whether
 * Sania holds data about the email address.
 */
export async function createPrivacyRequest(input: PrivacyRequestInput, idem: { key: string; hash: string }) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const reference = newPrivacyReference();
    try {
      return await db.$transaction(async (tx) => {
        const days = await getSetting(tx, "privacy.requestResponseDays");
        const contact = await tx.contact.findFirst({ where: { email: input.email, erasedAt: null }, select: { id: true } });
        const req = await tx.privacyRequest.create({
          data: {
            reference,
            type: input.type,
            fullName: input.fullName,
            email: input.email,
            phone: input.phone ? normalizePhone(input.phone) : null,
            details: input.existingReference ? `[Ref: ${input.existingReference}] ${input.details}` : input.details,
            contactId: contact?.id,
            dueAt: new Date(Date.now() + days * 86_400_000),
          },
          select: { id: true },
        });
        await tx.outboxMessage.createMany({
          data: [
            {
              type: "privacy.acknowledgement",
              idempotencyKey: `privacy-ack:${req.id}`,
              payload: { to: input.email, name: input.fullName, reference },
            },
            {
              type: "privacy.internal_alert",
              idempotencyKey: `privacy-alert:${req.id}`,
              payload: { reference, departmentKey: "privacy-grievance" },
            },
          ],
        });
        const response = { reference };
        await storeIdempotency(tx, "privacy", idem.key, idem.hash, 201, response);
        return response;
      });
    } catch (err) {
      if (isUniqueViolation(err) && String(err).includes("reference")) continue;
      throw err;
    }
  }
  throw new Error("privacy reference retries exhausted");
}

/**
 * Records a marketing-consent withdrawal for every contact with this email (QA-021). The ledger
 * is append-only; the latest MARKETING row governs sending. Same response whether or not the
 * email is known, so the endpoint cannot be used to discover who has contacted Sania.
 */
export async function withdrawMarketing(email: string): Promise<void> {
  const contacts = await db.contact.findMany({ where: { email, erasedAt: null }, select: { id: true } });
  if (!contacts.length) return;
  await db.consentRecord.createMany({
    data: contacts.map((c) => ({
      contactId: c.id,
      purpose: "MARKETING" as const,
      granted: false,
      noticeKey: "corporate",
      noticeVersion: "n/a-withdrawal",
      source: "privacy-choices",
    })),
  });
  // Pending marketing messages for these contacts are cancelled immediately.
  await db.outboxMessage.updateMany({
    where: { type: { startsWith: "marketing." }, status: { in: ["PENDING", "FAILED"] }, OR: contacts.map((c) => ({ payload: { path: ["contactId"], equals: c.id } })) },
    data: { status: "SKIPPED", lastError: "consent_withdrawn" },
  });
  logger.info("privacy.marketing_withdrawn", { count: contacts.length });
}
