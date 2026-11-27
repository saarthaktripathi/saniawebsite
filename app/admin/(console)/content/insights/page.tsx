import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { movePost, savePost } from "@/lib/admin/content";
import { AdminPage, Field, Panel, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Insights" };

type Props = { searchParams: Promise<{ edit?: string }> };

export default async function InsightsAdmin({ searchParams }: Props) {
  const { actor } = await requireAdmin("content.edit");
  const { edit } = await searchParams;
  const posts = await db.blogPost.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { updatedAt: "desc" } });
  const current = edit ? posts.find((p) => p.id === edit) : undefined;
  const sources = ((current?.sources as { label: string; url: string }[] | null) ?? []).map((s) => `${s.label} | ${s.url}`).join("\n");
  return (
    <AdminPage title="Insights" description="Articles are published only after editorial review by a second editor. Write original, sourced content; never invent statistics or client stories.">
      <Panel title={current ? `Edit: ${current.title}` : "New article"} className="mb-8">
        <ActionForm action={savePost} submitLabel="Save draft">
          {current && <input type="hidden" name="id" value={current.id} />}
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Title">
              <input name="title" required defaultValue={current?.title} maxLength={160} className={inputCls} />
            </Field>
            <Field label="Author (real, named person)">
              <input name="authorName" required defaultValue={current?.authorName} maxLength={120} className={inputCls} />
            </Field>
          </div>
          <Field label="Excerpt">
            <textarea name="excerpt" required rows={2} defaultValue={current?.excerpt} maxLength={300} className={inputCls} />
          </Field>
          <Field label="Body (plain text; blank line between paragraphs)">
            <textarea name="body" required rows={12} defaultValue={current?.body} className={inputCls} />
          </Field>
          <Field label="Sources (one per line: Label | https://url)">
            <textarea name="sources" rows={3} defaultValue={sources} className={inputCls} />
          </Field>
        </ActionForm>
      </Panel>
      <div className="space-y-4">
        {posts.map((p) => (
          <Panel key={p.id}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={p.status === "PUBLISHED" ? "success" : p.status === "IN_REVIEW" ? "warning" : "neutral"}>{p.status}</Badge>
              <span className="text-caption text-ink-600">Updated {fmtDate(p.updatedAt)}</span>
            </div>
            <p className="mt-2 font-bold">{p.title}</p>
            <p className="text-small text-ink-700">{p.excerpt}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`/admin/content/insights?edit=${p.id}`} className="min-h-10 rounded-control border-2 border-ink px-4 py-2 text-small font-bold">
                Edit
              </a>
              {p.status === "DRAFT" && can(actor, "content.submit") && (
                <ActionForm action={movePost} submitLabel="Submit for review" variant="secondary" inline>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="op" value="submit" />
                </ActionForm>
              )}
              {p.status === "IN_REVIEW" && can(actor, "content.publish") && (
                <ActionForm action={movePost} submitLabel="Approve & publish" inline>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="op" value="publish" />
                </ActionForm>
              )}
              <ActionForm action={movePost} submitLabel="Archive" variant="secondary" inline confirmText="Archive this article?">
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="op" value="archive" />
              </ActionForm>
            </div>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
