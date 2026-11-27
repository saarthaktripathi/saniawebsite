import Link from "next/link";
import { requireAnyPermission } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { VERTICAL_ORDER, verticals, operationalStatusText } from "@/config/verticals";
import { verticalContent } from "@/content/verticals";
import { verticalAccents } from "@/config/brand";
import { AdminPage, Panel } from "@/components/admin/ui";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Verticals" };

/** Seven-vertical management: ownership, content overrides, FAQs and pages for each vertical. */
export default async function VerticalsAdmin() {
  await requireAnyPermission(["content.edit", "departments.manage"]);
  const [depts, pages, faqs] = await Promise.all([
    db.department.findMany({ include: { primaryOwner: { select: { name: true } }, backupOwner: { select: { name: true } } } }),
    db.contentPage.findMany({ where: { path: { startsWith: "/verticals/" } }, select: { path: true, published: true, draftStatus: true } }),
    db.faq.groupBy({ by: ["scope", "status"], _count: { _all: true } }),
  ]);
  return (
    <AdminPage title="Seven verticals" description="Declared operational statuses come from the workbook and stay labelled as unverified until the Operating Capability release gate is approved.">
      <div className="grid gap-6 xl:grid-cols-2">
        {VERTICAL_ORDER.map((k) => {
          const v = verticals[k];
          const d = depts.find((x) => x.key === v.department);
          const overrides = pages.filter((p) => p.path === `/verticals/${k}` || p.path.startsWith(`/verticals/${k}/`));
          const published = faqs.filter((f) => f.scope === k && f.status === "PUBLISHED").reduce((n, f) => n + f._count._all, 0);
          return (
            <Panel key={k}>
              <div className="flex items-center gap-3">
                <span aria-hidden className="size-4 rounded-full" style={{ backgroundColor: verticalAccents[k].base }} />
                <h2 className="text-h4 font-bold">{v.name}</h2>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge>{operationalStatusText[v.operationalStatus]} (declared)</Badge>
                {!d?.primaryOwnerId && <Badge tone="danger">Queue has no owner</Badge>}
              </div>
              <dl className="mt-3 grid gap-2 text-small sm:grid-cols-2">
                <div>
                  <dt className="font-bold">Queue</dt>
                  <dd>
                    {d?.name ?? v.department} — {d?.primaryOwner?.name ?? "no primary"} / {d?.backupOwner?.name ?? "no backup"}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">Pages</dt>
                  <dd>
                    1 landing + {verticalContent[k].topics.length} guides · {overrides.filter((o) => o.published).length} live overrides
                  </dd>
                </div>
                <div>
                  <dt className="font-bold">CMS FAQs published</dt>
                  <dd>{published}</dd>
                </div>
                <div>
                  <dt className="font-bold">Primary CTA</dt>
                  <dd className="font-mono text-caption">{v.primaryCta.href}</dd>
                </div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-4 text-small font-bold">
                <Link href={`/admin/content?path=/verticals/${k}`} className="text-royal underline">
                  Edit landing page
                </Link>
                <Link href="/admin/content/faqs" className="text-royal underline">
                  Manage FAQs
                </Link>
                <Link href="/admin/departments" className="text-royal underline">
                  Queue owners
                </Link>
                <Link href={`/verticals/${k}`} className="text-royal underline">
                  View page
                </Link>
              </div>
            </Panel>
          );
        })}
      </div>
    </AdminPage>
  );
}
