import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";

export interface EnquiryNotificationInput {
  enquiryId: string;
  reference: string;
  formTitle: string;
  departmentKey: string;
  ownerIds: string[];
  fallback: boolean;
  recipientEmail: string;
  recipientName: string;
}

/**
 * Writes notification intents to the transactional outbox inside the enquiry transaction.
 * Delivery happens later (lib/notifications/worker.ts), so a provider outage never loses an
 * enquiry (QA-016) and idempotency keys guarantee at-most-once sending per action.
 */
export async function enqueueEnquiryNotifications(tx: Prisma.TransactionClient, n: EnquiryNotificationInput): Promise<void> {
  const rows: Prisma.OutboxMessageCreateManyInput[] = [
    {
      type: "enquiry.acknowledgement",
      idempotencyKey: `ack:${n.enquiryId}`,
      enquiryId: n.enquiryId,
      // Recipient address is needed for delivery; it is removed from the payload once sent.
      payload: { to: n.recipientEmail, name: n.recipientName, reference: n.reference, formTitle: n.formTitle },
    },
    {
      type: "enquiry.internal_alert",
      idempotencyKey: `alert:${n.enquiryId}`,
      enquiryId: n.enquiryId,
      payload: { reference: n.reference, formTitle: n.formTitle, departmentKey: n.departmentKey, ownerIds: n.ownerIds },
    },
  ];
  if (n.fallback) {
    rows.push({
      type: "crm.fallback_alert",
      idempotencyKey: `fallback:${n.enquiryId}`,
      enquiryId: n.enquiryId,
      payload: { reference: n.reference, departmentKey: n.departmentKey },
    });
  }
  await tx.outboxMessage.createMany({ data: rows });
}
