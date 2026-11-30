import Link from "next/link";
import { requireAdmin, can } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { scopedEnquiryWhere } from "@/lib/auth/authorize";
import { AdminPage, DataTable, Metric, Panel, Td, fmtDate } from "@/components/admin/ui";
import { categoryLabel } from "@/lib/crm/admin-service";
import { DEPARTMENTS, type DepartmentKey } from "@/config/departments";

export const metadata = { title: "Dashboard" };

/** All figures are live database counts within the viewer's authorized scope — never sample data. */
export default async function DashboardPage() {
  const { actor } = await requireAdmin("dashboard.view");
  const scope = scopedEnquiryWhere(actor);
  const canEnquiries = Boolean(scope);

  const [total, fresh, unassigned, fallback, byCategory, byStatus, byCity, apps, recent, outbox, unownedDepts] = await Promise.all([
    scope ? db.enquiry.count({ where: scope }) : 0,
    scope ? db.enquiry.count({ where: { AND: [scope, { status: "NEW" }] } }) : 0,
    scope ? db.enquiry.count({ where: { AND: [scope, { assigneeId: null, status: { in: ["NEW", "ASSIGNED", "IN_REVIEW"] } }] } }) : 0,
    scope ? db.enquiry.count({ where: { AND: [scope, { routingState: "FALLBACK", status: { notIn: ["RESOLVED", "CLOSED", "REJECTED"] } }] } }) : 0,
    scope ? db.enquiry.groupBy({ by: ["categoryKey"], where: scope, _count: { _all: true }, orderBy: { _count: { categoryKey: "desc" } } }) : [],
    scope ? db.enquiry.groupBy({ by: ["status"], where: scope, _count: { _all: true } }) : [],
    scope ? db.enquiry.groupBy({ by: ["city"], where: scope, _count: { _all: true }, orderBy: { _count: { city: "desc" } }, take: 8 }) : [],
    can(actor, "partnership.review") ? db.partnershipApplication.groupBy({ by: ["status"], _count: { _all: true } }) : [],
    can(actor, "audit.read") ? db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { actor: { select: { name: true } } } }) : [],
    can(actor, "notifications.read") ? db.outboxMessage.groupBy({ by: ["status"], _count: { _all: true } }) : [],
    can(actor, "departments.manage") ? db.department.count({ where: { primaryOwnerId: null, backupOwnerId: null, active: true } }) : 0,
  ]);

  const deadCount = outbox.find((o) => o.status === "DEAD")?._count._all ?? 0;

  return (
    <AdminPage title={`Welcome, ${actor.name.split(" ")[0]}`} description="Live figures within your access scope.">
      {canEnquiries && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Metric label="Total enquiries" value={total} href="/admin/enquiries" />
          <Metric label="New" value={fresh} href="/admin/enquiries?status=NEW" />
          <Metric label="Pending assignment" value={unassigned} href="/admin/enquiries?assigned=none" />
          <Metric label="Fallback queue" value={fallback} href="/admin/enquiries?routing=FALLBACK" tone={fallback ? "alert" : "default"} />
        </div>
      )}
      {(unownedDepts > 0 || deadCount > 0) && (
        <div className="mt-6 space-y-3">
          {unownedDepts > 0 && (
            <p role="alert" className="rounded-control border-l-4 border-danger bg-danger-bg p-4 text-small">
              <strong>{unownedDepts} active queues have no owner.</strong> Enquiries to them land in the fallback queue.{" "}
              <Link href="/admin/departments" className="font-bold underline">
                Assign owners
              </Link>
            </p>
          )}
          {deadCount > 0 && (
            <p role="alert" className="rounded-control border-l-4 border-danger bg-danger-bg p-4 text-small">
              <strong>{deadCount} notifications failed permanently.</strong>{" "}
              <Link href="/admin/notifications?status=DEAD" className="font-bold underline">
                Review
              </Link>
            </p>
          )}
        </div>
      )}
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        {canEnquiries && (
          <Panel title="Enquiries by form / vertical">
            {byCategory.length ? (
              <ul className="space-y-2 text-small">
                {byCategory.map((c) => (
                  <li key={c.categoryKey} className="flex justify-between gap-4">
                    <Link href={`/admin/enquiries?category=${c.categoryKey}`} className="text-royal underline">
                      {categoryLabel(c.categoryKey)}
                    </Link>
                    <span className="font-bold">{c._count._all}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-small text-ink-600">No enquiries yet.</p>
            )}
          </Panel>
        )}
        {canEnquiries && (
          <Panel title="Enquiry status (conversion pipeline)">
            {byStatus.length ? (
              <ul className="space-y-2 text-small">
                {byStatus.map((s) => (
                  <li key={s.status} className="flex justify-between">
                    <Link href={`/admin/enquiries?status=${s.status}`} className="text-royal underline">
                      {s.status.replace("_", " ")}
                    </Link>
                    <span className="font-bold">{s._count._all}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-small text-ink-600">No enquiries yet.</p>
            )}
          </Panel>
        )}
        {canEnquiries && (
          <Panel title="Enquiries by city (submitted)">
            {byCity.length ? (
              <ul className="space-y-2 text-small">
                {byCity.map((c) => (
                  <li key={c.city ?? "unknown"} className="flex justify-between">
                    <span>{c.city ?? "Not given"}</span>
                    <span className="font-bold">{c._count._all}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-small text-ink-600">No enquiries yet.</p>
            )}
          </Panel>
        )}
        {apps.length > 0 && (
          <Panel title="Partnership applications">
            <ul className="space-y-2 text-small">
              {apps.map((a) => (
                <li key={a.status} className="flex justify-between">
                  <span>{a.status.replace("_", " ")}</span>
                  <span className="font-bold">{a._count._all}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      {recent.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-h4 font-bold">Recent administrative activity</h2>
          <DataTable caption="Recent audit events" head={["When", "Who", "Action", "Outcome"]}>
            {recent.map((r) => (
              <tr key={String(r.id)}>
                <Td>{fmtDate(r.createdAt)}</Td>
                <Td>{r.actor?.name ?? "—"}</Td>
                <Td className="font-mono text-caption">{r.action}</Td>
                <Td>{r.outcome}</Td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}
      {!canEnquiries && (
        <Panel title="Your workspace">
          <p className="text-small text-ink-700">
            Your role does not include CRM access. Use the menu to reach the modules available to you{actor.departments.length ? "" : ""}.
          </p>
          <p className="mt-2 text-caption text-ink-600">Departments: {actor.departments.map((d) => DEPARTMENTS[d as DepartmentKey]?.name ?? d).join(", ") || "none"}</p>
        </Panel>
      )}
    </AdminPage>
  );
}
