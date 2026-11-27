import { revalidatePath } from "next/cache";
import { z } from "zod";
import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { processOutboxBatch, requeueMessage } from "@/lib/notifications/worker";
import { env } from "@/lib/env";
import { AdminPage, DataTable, Metric, Td, fmtDate } from "@/components/admin/ui";
import { ActionForm, type ActionResult } from "@/components/admin/action-form";
import type { OutboxStatus } from "@/lib/generated/prisma/client";

export const metadata = { title: "Notifications" };

const STATUSES: OutboxStatus[] = ["PENDING", "PROCESSING", "SENT", "FAILED", "DEAD", "SKIPPED"];

async function retryAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("notifications.retry");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return { ok: false, message: "Invalid message." };
  await requeueMessage(id.data);
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "notification.retry", targetType: "outbox", targetId: id.data });
  revalidatePath("/admin/notifications");
  return { ok: true, message: "Queued for another attempt." };
}

async function runNow(): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("notifications.retry");
  const r = await processOutboxBatch(50);
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "notification.run", metadata: { ...r } });
  revalidatePath("/admin/notifications");
  return { ok: true, message: `Processed ${r.claimed}: ${r.sent} sent, ${r.skipped} skipped, ${r.retried} retrying, ${r.dead} failed.` };
}

type Props = { searchParams: Promise<{ status?: string }> };

export default async function NotificationsAdmin({ searchParams }: Props) {
  const { actor } = await requireAdmin("notifications.read");
  const { status } = await searchParams;
  const filter = STATUSES.includes(status as OutboxStatus) ? (status as OutboxStatus) : undefined;
  const [counts, rows] = await Promise.all([
    db.outboxMessage.groupBy({ by: ["status"], _count: { _all: true } }),
    db.outboxMessage.findMany({ where: filter ? { status: filter } : {}, orderBy: { createdAt: "desc" }, take: 100, include: { enquiry: { select: { reference: true } } } }),
  ]);
  const count = (s: OutboxStatus) => counts.find((c) => c.status === s)?._count._all ?? 0;
  return (
    <AdminPage title="Notification monitoring" description={`Email provider: ${env().EMAIL_PROVIDER}. Payloads are minimised after delivery; recipient addresses are never logged.`}>
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {STATUSES.map((s) => (
          <Metric key={s} label={s} value={count(s)} href={`/admin/notifications?status=${s}`} tone={(s === "DEAD" || s === "FAILED") && count(s) ? "alert" : "default"} />
        ))}
      </div>
      {can(actor, "notifications.retry") && (
        <div className="my-6">
          <ActionForm action={runNow} submitLabel="Process queue now" variant="secondary" />
        </div>
      )}
      <DataTable caption="Outbox messages" head={["Created", "Type", "Enquiry", "Status", "Attempts", "Last error", ""]} empty={rows.length === 0}>
        {rows.map((m) => (
          <tr key={m.id}>
            <Td>{fmtDate(m.createdAt)}</Td>
            <Td className="font-mono text-caption">{m.type}</Td>
            <Td>{m.enquiry?.reference ?? "—"}</Td>
            <Td>{m.status}</Td>
            <Td>
              {m.attempts}/{m.maxAttempts}
            </Td>
            <Td className="max-w-xs truncate text-caption">{m.lastError ?? "—"}</Td>
            <Td>
              {can(actor, "notifications.retry") && (m.status === "FAILED" || m.status === "DEAD") && (
                <ActionForm action={retryAction} submitLabel="Retry" variant="secondary" inline>
                  <input type="hidden" name="id" value={m.id} />
                </ActionForm>
              )}
            </Td>
          </tr>
        ))}
      </DataTable>
    </AdminPage>
  );
}
