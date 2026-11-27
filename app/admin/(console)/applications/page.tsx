import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { scopedEnquiryWhere } from "@/lib/auth/authorize";
import { db } from "@/lib/database/client";
import { AdminPage, DataTable, Td, fmtDate, inputCls, labelCls } from "@/components/admin/ui";
import { partnershipsMeta } from "@/config/partnerships";
import type { PartnerKey } from "@/content/types";
import type { ApplicationStatus } from "@/lib/generated/prisma/client";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Partnership applications" };

const STATUSES: ApplicationStatus[] = ["SUBMITTED", "UNDER_REVIEW", "DUE_DILIGENCE", "AGREEMENT_PENDING", "APPROVED", "DECLINED", "WITHDRAWN"];

type Props = { searchParams: Promise<{ status?: string; type?: string }> };

export default async function ApplicationsPage({ searchParams }: Props) {
  const { actor } = await requireAdmin("partnership.review");
  const sp = await searchParams;
  const scope = scopedEnquiryWhere(actor);
  const rows = scope
    ? await db.partnershipApplication.findMany({
        where: {
          enquiry: scope,
          ...(STATUSES.includes(sp.status as ApplicationStatus) ? { status: sp.status as ApplicationStatus } : {}),
          ...(sp.type && Object.hasOwn(partnershipsMeta, sp.type) ? { partnerKey: sp.type } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 200,
        include: { enquiry: { select: { id: true, reference: true, city: true, contact: { select: { fullName: true } }, organization: { select: { name: true } } } } },
      })
    : [];
  return (
    <AdminPage title="Partnership applications" description="Corporate, institutional, training, Job Mitra franchise, recruitment, technology and international applications. None is ever approved automatically.">
      <form method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-card bg-white p-5 shadow-card">
        <label>
          <span className={labelCls}>Type</span>
          <select name="type" defaultValue={sp.type ?? ""} className={inputCls}>
            <option value="">All</option>
            {Object.values(partnershipsMeta).map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={labelCls}>Stage</span>
          <select name="status" defaultValue={sp.status ?? ""} className={inputCls}>
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <button className={buttonClass("primary", "md")}>Filter</button>
      </form>
      <DataTable caption="Applications" head={["Reference", "Type", "Applicant", "Stage", "Submitted"]} empty={rows.length === 0}>
        {rows.map((r) => (
          <tr key={r.id}>
            <Td>
              <Link href={`/admin/enquiries/${r.enquiry.id}`} className="font-mono font-bold text-royal underline">
                {r.enquiry.reference}
              </Link>
            </Td>
            <Td>{partnershipsMeta[r.partnerKey as PartnerKey]?.name ?? r.partnerKey}</Td>
            <Td>
              {r.enquiry.organization?.name ?? r.enquiry.contact.fullName}
              {r.enquiry.city && <div className="text-caption text-ink-600">{r.enquiry.city}</div>}
            </Td>
            <Td>{r.status.replace("_", " ")}</Td>
            <Td>{fmtDate(r.createdAt)}</Td>
          </tr>
        ))}
      </DataTable>
    </AdminPage>
  );
}
