import Link from "next/link";
import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { ROUTE_MANIFEST } from "@/config/routes";
import { isSensitiveContentPath } from "@/config/permissions";
import { publishPage, restoreRevision, savePageDraft, submitPage, unpublishPage } from "@/lib/admin/content";
import { AdminPage, DataTable, Field, Panel, Td, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Pages and SEO" };

type Props = { searchParams: Promise<{ path?: string; section?: string }> };

export default async function ContentAdmin({ searchParams }: Props) {
  const { actor } = await requireAdmin("content.edit");
  const sp = await searchParams;
  const routes = ROUTE_MANIFEST.filter((r) => !r.template && (!sp.section || r.section === sp.section));
  const pages = await db.contentPage.findMany({ select: { path: true, draftStatus: true, publishedVersion: true, publishedAt: true, published: true } });
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const selected = sp.path ? ROUTE_MANIFEST.find((r) => r.path === sp.path && !r.template) : undefined;
  const page = selected ? await db.contentPage.findUnique({ where: { path: selected.path }, include: { revisions: { orderBy: { createdAt: "desc" }, take: 10 } } }) : null;
  const draft = (page?.draft ?? {}) as Record<string, string>;
  const sections = Array.from(new Set(ROUTE_MANIFEST.map((r) => r.section)));

  return (
    <AdminPage title="Pages and SEO" description="Override a page's heading, lead text and search metadata without a code change. Changes go live only after a second person approves them.">
      {selected && (
        <Panel title={`Edit ${selected.name} (${selected.path})`} className="mb-8">
          {isSensitiveContentPath(selected.path) && <p className="mb-3 rounded-control bg-warning-bg/60 p-3 text-small">Legal / corporate page: publishing requires a sensitive-content approver.</p>}
          <ActionForm action={savePageDraft} submitLabel="Save draft">
            <input type="hidden" name="path" value={selected.path} />
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Page heading (H1)">
                <input name="title" defaultValue={draft.title ?? ""} maxLength={160} className={inputCls} />
              </Field>
              <Field label="SEO title (≤ 70 chars)">
                <input name="metaTitle" defaultValue={draft.metaTitle ?? ""} maxLength={70} className={inputCls} />
              </Field>
            </div>
            <Field label="Lead paragraph">
              <textarea name="lead" rows={3} defaultValue={draft.lead ?? ""} maxLength={600} className={inputCls} />
            </Field>
            <Field label="Meta description (≤ 170 chars)">
              <textarea name="metaDescription" rows={2} defaultValue={draft.metaDescription ?? ""} maxLength={170} className={inputCls} />
            </Field>
          </ActionForm>
          <div className="mt-4 flex flex-wrap gap-2">
            {can(actor, "content.submit") && (
              <ActionForm action={submitPage} submitLabel="Submit for review" variant="secondary" inline>
                <input type="hidden" name="path" value={selected.path} />
              </ActionForm>
            )}
            {can(actor, "content.publish") && (
              <>
                <ActionForm action={publishPage} submitLabel="Approve & publish" inline>
                  <input type="hidden" name="path" value={selected.path} />
                </ActionForm>
                <ActionForm action={unpublishPage} submitLabel="Remove override" variant="secondary" inline confirmText="Revert this page to its default content?">
                  <input type="hidden" name="path" value={selected.path} />
                </ActionForm>
              </>
            )}
          </div>
          {page && (
            <div className="mt-6">
              <p className="text-small">
                Draft status: <strong>{page.draftStatus}</strong> · published version {page.publishedVersion}
                {page.publishedAt && ` (${fmtDate(page.publishedAt)})`}
              </p>
              <h3 className="mt-4 text-small font-bold">Version history</h3>
              <ul className="mt-2 space-y-2 text-caption">
                {page.revisions.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3">
                    <span>
                      {fmtDate(r.createdAt)} · {r.action} · v{r.version}
                    </span>
                    <ActionForm action={restoreRevision} submitLabel="Restore as draft" variant="secondary" inline>
                      <input type="hidden" name="revisionId" value={r.id} />
                    </ActionForm>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      )}

      <form method="get" className="mb-4 flex flex-wrap items-end gap-3">
        <label>
          <span className="mb-1 block text-caption font-bold">Section</span>
          <select name="section" defaultValue={sp.section ?? ""} className={inputCls}>
            <option value="">All</option>
            {sections.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <button className="min-h-10 rounded-control bg-ink px-4 text-small font-bold text-white">Filter</button>
      </form>
      <DataTable caption="Routes" head={["ID", "Page", "Path", "Slice", "Override", ""]}>
        {routes.map((r) => {
          const p = byPath.get(r.path);
          return (
            <tr key={r.id}>
              <Td className="font-mono text-caption">{r.id}</Td>
              <Td>{r.name}</Td>
              <Td className="font-mono text-caption">{r.path}</Td>
              <Td>{r.slice}</Td>
              <Td>
                {p?.published ? <Badge tone="success">Live v{p.publishedVersion}</Badge> : <Badge>Default</Badge>} {p && p.draftStatus === "IN_REVIEW" && <Badge tone="warning">In review</Badge>}
              </Td>
              <Td>
                <Link href={`/admin/content?path=${encodeURIComponent(r.path)}`} className="font-bold text-royal underline">
                  Edit
                </Link>
              </Td>
            </tr>
          );
        })}
      </DataTable>
    </AdminPage>
  );
}
