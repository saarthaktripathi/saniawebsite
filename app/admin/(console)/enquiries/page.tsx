import Link from "next/link";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { ENQUIRY_READ_PERMISSIONS, can, requireAnyPermission } from "@/lib/auth/session";
import { listEnquiries, categoryLabel, type EnquiryFilters } from "@/lib/crm/admin-service";
import { AdminPage, DataTable, Pagination, Td, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { FORMS } from "@/config/forms";
import { DEPARTMENTS, type DepartmentKey } from "@/config/departments";

export const metadata = { title: "Enquiries" };

const STATUSES = ["NEW", "ASSIGNED", "IN_REVIEW", "CONTACTED", "QUALIFIED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"];

type Props = { searchParams: Promise<Record<string, string | undefined>> };
type Row = Awaited<ReturnType<typeof listEnquiries>>["rows"][number];

function Flags({ r }: { r: Row }) {
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {r.routingState === "FALLBACK" && <Badge tone="danger">Fallback</Badge>}
      {r.restricted && <Badge tone="warning">Restricted</Badge>}
      {r.possibleDuplicateOfId && <Badge>Possible duplicate</Badge>}
      {r.priority !== "NORMAL" && <Badge tone={r.priority === "URGENT" || r.priority === "HIGH" ? "danger" : "neutral"}>{r.priority}</Badge>}
    </div>
  );
}

export default async function EnquiriesPage({ searchParams }: Props) {
  const { actor } = await requireAnyPermission(ENQUIRY_READ_PERMISSIONS);
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const filters: EnquiryFilters = {
    q: sp.q,
    status: STATUSES.includes(sp.status ?? "") ? sp.status : undefined,
    department: sp.department,
    category: sp.category,
    routing: sp.routing,
    city: sp.city,
    assigned: sp.assigned === "me" || sp.assigned === "none" ? sp.assigned : undefined,
    from: sp.from,
    to: sp.to,
  };
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const { rows, total, pages } = await listEnquiries(actor, filters, page);
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `/admin/enquiries?${u}`;
  };
  const exportQs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]).toString();

  const filterFields = (
    <>
      <label className="lg:col-span-2">
        <span className={labelCls}>Search (reference, name, email, organization)</span>
        <input name="q" defaultValue={sp.q} className={inputCls} />
      </label>
      <label>
        <span className={labelCls}>Status</span>
        <select name="status" defaultValue={sp.status ?? ""} className={inputCls}>
          <option value="">Any</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace("_", " ")}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelCls}>Form</span>
        <select name="category" defaultValue={sp.category ?? ""} className={inputCls}>
          <option value="">Any</option>
          {FORMS.map((f) => (
            <option key={f.key} value={f.key}>
              {f.title}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelCls}>Department</span>
        <select name="department" defaultValue={sp.department ?? ""} className={inputCls}>
          <option value="">Any</option>
          {(Object.keys(DEPARTMENTS) as DepartmentKey[]).map((d) => (
            <option key={d} value={d}>
              {DEPARTMENTS[d].name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className={labelCls}>Routing</span>
        <select name="routing" defaultValue={sp.routing ?? ""} className={inputCls}>
          <option value="">Any</option>
          <option value="FALLBACK">Fallback queue (unowned)</option>
          <option value="ROUTED">Routed</option>
        </select>
      </label>
      <label>
        <span className={labelCls}>Assignment</span>
        <select name="assigned" defaultValue={sp.assigned ?? ""} className={inputCls}>
          <option value="">Any</option>
          <option value="me">Assigned to me</option>
          <option value="none">Unassigned</option>
        </select>
      </label>
      <label>
        <span className={labelCls}>City</span>
        <input name="city" defaultValue={sp.city} className={inputCls} />
      </label>
      <label>
        <span className={labelCls}>From</span>
        <input type="date" name="from" defaultValue={sp.from} className={inputCls} />
      </label>
      <label>
        <span className={labelCls}>To</span>
        <input type="date" name="to" defaultValue={sp.to} className={inputCls} />
      </label>
      <div className="flex items-end gap-3 lg:col-span-2">
        <button type="submit" className={buttonClass("primary", "md")}>
          Apply filters
        </button>
        <Link href="/admin/enquiries" className="text-small font-bold text-royal underline">
          Clear
        </Link>
      </div>
    </>
  );

  return (
    <AdminPage
      title="Enquiries"
      description={`${total} enquiries within your access scope. Restricted queues (payroll, privacy) appear only for authorized members.`}
      actions={
        can(actor, "enquiry.export") ? (
          <a href={`/api/v1/admin/enquiries/export?${exportQs}`} className={buttonClass("secondary", "md")}>
            Export CSV
          </a>
        ) : undefined
      }
    >
      {/* Phones: filters fold away so results come first, and each enquiry is a card instead of a
          720px table row. From md up the open filter bar and table are unchanged. */}
      <details className="group mb-4 rounded-card bg-white shadow-card md:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-bold [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <SlidersHorizontal aria-hidden className="size-5" />
            Filters
            {activeFilters > 0 && <span className="text-small text-royal">({activeFilters} active)</span>}
          </span>
          <ChevronDown aria-hidden className="size-5 transition-transform group-open:rotate-180" />
        </summary>
        <form method="get" className="grid gap-3 border-t border-ink-100 p-5 sm:grid-cols-2" aria-label="Filter enquiries">
          {filterFields}
        </form>
      </details>
      <form method="get" className="mb-6 hidden gap-3 rounded-card bg-white p-5 shadow-card md:grid md:grid-cols-2 lg:grid-cols-4" aria-label="Filter enquiries">
        {filterFields}
      </form>

      <ul className="space-y-3 md:hidden" aria-label="Enquiries">
        {rows.map((r) => (
          <li key={r.id} className="relative rounded-card bg-white p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/admin/enquiries/${r.id}`}
                className="font-mono text-small font-bold text-royal underline after:absolute after:inset-0 after:rounded-card"
              >
                {r.reference}
              </Link>
              <span className="shrink-0 text-caption text-ink-600">{fmtDate(r.submittedAt)}</span>
            </div>
            <p className="mt-2 font-bold">{r.contact.fullName}</p>
            {(r.organization || r.city) && <p className="text-caption text-ink-600">{[r.organization?.name, r.city].filter(Boolean).join(" · ")}</p>}
            <p className="mt-1 text-small text-ink-700">{categoryLabel(r.categoryKey)}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-caption">
              <div>
                <dt className="text-ink-600">Status</dt>
                <dd className="font-bold">{r.status.replace("_", " ")}</dd>
              </div>
              <div>
                <dt className="text-ink-600">Assignee</dt>
                <dd className="font-bold">{r.assignee?.name ?? "—"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-ink-600">Queue</dt>
                <dd className="font-bold">{DEPARTMENTS[r.departmentKey as DepartmentKey]?.name ?? r.departmentKey}</dd>
              </div>
              {r.followUpAt && (
                <div className="col-span-2">
                  <dt className="text-ink-600">Follow up</dt>
                  <dd className="font-bold">{fmtDate(r.followUpAt)}</dd>
                </div>
              )}
            </dl>
            <Flags r={r} />
          </li>
        ))}
        {rows.length === 0 && <li className="rounded-card bg-white p-6 text-center text-small text-ink-600 shadow-card">No records match.</li>}
      </ul>

      <div className="hidden md:block">
        <DataTable caption="Enquiries" head={["Reference", "Form", "From", "Status", "Queue", "Assignee", "Received"]} empty={rows.length === 0}>
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-athens/50">
              <Td>
                <Link href={`/admin/enquiries/${r.id}`} className="font-mono font-bold text-royal underline">
                  {r.reference}
                </Link>
                <Flags r={r} />
              </Td>
              <Td>{categoryLabel(r.categoryKey)}</Td>
              <Td>
                {r.contact.fullName}
                {r.organization && <div className="text-caption text-ink-600">{r.organization.name}</div>}
                {r.city && <div className="text-caption text-ink-600">{r.city}</div>}
              </Td>
              <Td>{r.status.replace("_", " ")}</Td>
              <Td>{DEPARTMENTS[r.departmentKey as DepartmentKey]?.name ?? r.departmentKey}</Td>
              <Td>{r.assignee?.name ?? "—"}</Td>
              <Td>
                {fmtDate(r.submittedAt)}
                {r.followUpAt && <div className="text-caption text-ink-600">Follow up: {fmtDate(r.followUpAt)}</div>}
              </Td>
            </tr>
          ))}
        </DataTable>
      </div>
      <Pagination page={page} pages={pages} makeHref={qs} />
    </AdminPage>
  );
}
