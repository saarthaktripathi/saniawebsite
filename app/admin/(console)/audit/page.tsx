import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { AdminPage, DataTable, Pagination, Td, fmtDate, inputCls } from "@/components/admin/ui";
import type { AuditOutcome } from "@/lib/generated/prisma/client";

export const metadata = { title: "Audit log" };

type Props = { searchParams: Promise<{ action?: string; outcome?: string; page?: string }> };

export default async function AuditPage({ searchParams }: Props) {
  await requireAdmin("audit.read");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const outcome = ["SUCCESS", "FAILURE", "DENIED"].includes(sp.outcome ?? "") ? (sp.outcome as AuditOutcome) : undefined;
  const where = { ...(sp.action ? { action: { startsWith: sp.action.slice(0, 60) } } : {}), ...(outcome ? { outcome } : {}) };
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50, include: { actor: { select: { name: true } } } }),
    db.auditLog.count({ where }),
  ]);
  return (
    <AdminPage title="Audit log" description="Authentication events, authorization denials, administrative changes and sensitive-record access. Contents of forms, passwords and tokens are never recorded.">
      <form method="get" className="mb-6 flex flex-wrap gap-3">
        <input name="action" defaultValue={sp.action} placeholder="Action prefix, e.g. auth." className={`${inputCls} max-w-xs`} aria-label="Action prefix" />
        <select name="outcome" defaultValue={sp.outcome ?? ""} className={`${inputCls} max-w-[12rem]`} aria-label="Outcome">
          <option value="">Any outcome</option>
          <option>SUCCESS</option>
          <option>FAILURE</option>
          <option>DENIED</option>
        </select>
        <button className="rounded-control bg-ink px-4 text-small font-bold text-white">Filter</button>
      </form>
      <DataTable caption="Audit events" head={["When", "Actor", "Action", "Target", "Outcome", "Request"]} empty={rows.length === 0}>
        {rows.map((r) => (
          <tr key={String(r.id)}>
            <Td>{fmtDate(r.createdAt)}</Td>
            <Td>{r.actor?.name ?? "—"}</Td>
            <Td className="font-mono text-caption">{r.action}</Td>
            <Td className="text-caption">
              {r.targetType} {r.targetId}
            </Td>
            <Td>{r.outcome}</Td>
            <Td className="font-mono text-caption">{r.requestId?.slice(0, 8) ?? "—"}</Td>
          </tr>
        ))}
      </DataTable>
      <Pagination page={page} pages={Math.ceil(total / 50)} makeHref={(p) => `/admin/audit?${new URLSearchParams({ ...(sp.action ? { action: sp.action } : {}), ...(outcome ? { outcome } : {}), page: String(p) })}`} />
    </AdminPage>
  );
}
