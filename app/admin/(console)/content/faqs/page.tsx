import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { moveFaq, saveFaq } from "@/lib/admin/content";
import { AdminPage, Field, Panel, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "@/config/partnerships";
import { PLATFORM_ORDER, platformsMeta } from "@/config/platforms";

export const metadata = { title: "FAQs" };

const SCOPES = [
  ...VERTICAL_ORDER.map((v) => ({ value: v, label: verticals[v].name })),
  ...PARTNERSHIP_ORDER.map((p) => ({ value: `partner:${p}`, label: `Partnership — ${partnershipsMeta[p].name}` })),
  ...PLATFORM_ORDER.map((p) => ({ value: `platform:${p}`, label: `Platform — ${platformsMeta[p].name}` })),
];

export default async function FaqAdmin() {
  const { actor } = await requireAdmin("content.edit");
  const faqs = await db.faq.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: [{ scope: "asc" }, { sortOrder: "asc" }] });
  return (
    <AdminPage title="FAQs" description="Published FAQs appear after the approved FAQs already on each vertical, partnership or platform page.">
      <Panel title="New FAQ" className="mb-8">
        <ActionForm action={saveFaq} submitLabel="Save draft">
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Page" className="md:col-span-2">
              <select name="scope" className={inputCls}>
                {SCOPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Order">
              <input name="sortOrder" type="number" defaultValue={0} min={0} max={999} className={inputCls} />
            </Field>
          </div>
          <Field label="Question">
            <input name="question" required maxLength={300} className={inputCls} />
          </Field>
          <Field label="Answer (plain text)">
            <textarea name="answer" required rows={4} maxLength={3000} className={inputCls} />
          </Field>
        </ActionForm>
      </Panel>
      <div className="space-y-4">
        {faqs.map((f) => (
          <Panel key={f.id}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={f.status === "PUBLISHED" ? "success" : f.status === "IN_REVIEW" ? "warning" : "neutral"}>{f.status}</Badge>
              <span className="text-caption text-ink-600">{SCOPES.find((s) => s.value === f.scope)?.label ?? f.scope}</span>
            </div>
            <p className="mt-2 font-bold">{f.question}</p>
            <p className="mt-1 whitespace-pre-wrap text-small text-ink-700">{f.answer}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {f.status === "DRAFT" && can(actor, "content.submit") && (
                <ActionForm action={moveFaq} submitLabel="Submit for review" variant="secondary" inline>
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="op" value="submit" />
                </ActionForm>
              )}
              {f.status === "IN_REVIEW" && can(actor, "content.publish") && (
                <ActionForm action={moveFaq} submitLabel="Approve & publish" inline>
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="op" value="publish" />
                </ActionForm>
              )}
              <ActionForm action={moveFaq} submitLabel="Archive" variant="secondary" inline confirmText="Archive this FAQ?">
                <input type="hidden" name="id" value={f.id} />
                <input type="hidden" name="op" value="archive" />
              </ActionForm>
            </div>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
