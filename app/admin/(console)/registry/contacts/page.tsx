import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { saveContact, verifyContact } from "@/lib/admin/registry";
import { AdminPage, Field, Panel, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { DEPARTMENTS, type DepartmentKey } from "@/config/departments";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";

export const metadata = { title: "Contact directory" };

export default async function ContactsAdmin() {
  const { actor } = await requireAdmin("registry.contacts.edit");
  const verifier = can(actor, "registry.contacts.verify");
  const rows = await db.contactDirectoryEntry.findMany({ orderBy: [{ departmentKey: "asc" }, { label: "asc" }] });
  return (
    <AdminPage title="Contact directory" description="Department phone numbers, emails, WhatsApp and callback routes. Publish only after the channel has been tested and is staffed (workbook DEV-009, V3-049).">
      <Panel title="Add a contact" className="mb-8">
        <ActionForm action={saveContact} submitLabel="Add contact">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Label">
              <input name="label" required placeholder="e.g. Recruitment desk" className={inputCls} />
            </Field>
            <Field label="Channel">
              <select name="channel" className={inputCls}>
                <option value="PHONE">Phone</option>
                <option value="EMAIL">Email</option>
                <option value="WHATSAPP">WhatsApp (only if authorized)</option>
                <option value="CALLBACK">Callback</option>
              </select>
            </Field>
            <Field label="Value">
              <input name="value" required className={inputCls} />
            </Field>
            <Field label="Department">
              <select name="departmentKey" className={inputCls}>
                <option value="">Corporate</option>
                {(Object.keys(DEPARTMENTS) as DepartmentKey[]).map((d) => (
                  <option key={d} value={d}>
                    {DEPARTMENTS[d].name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Vertical">
              <select name="verticalKey" className={inputCls}>
                <option value="">—</option>
                {VERTICAL_ORDER.map((v) => (
                  <option key={v} value={v}>
                    {verticals[v].shortName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Hours">
              <input name="hours" className={inputCls} />
            </Field>
            <Field label="Coverage">
              <input name="coverage" className={inputCls} />
            </Field>
          </div>
        </ActionForm>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.length === 0 && <p className="text-small text-ink-600">No contacts registered yet. The public site shows enquiry forms only.</p>}
        {rows.map((r) => (
          <Panel key={r.id}>
            <p className="font-bold">
              {r.label} · {r.channel}
            </p>
            <p className="text-small">{r.value}</p>
            <p className="text-caption text-ink-600">{r.departmentKey ? DEPARTMENTS[r.departmentKey as DepartmentKey]?.name : "Corporate"}</p>
            <div className="mt-2 flex gap-2">
              <Badge tone={r.verified ? "success" : "warning"}>{r.verified ? "Verified" : "Not verified"}</Badge>
              <Badge tone={r.published ? "success" : "neutral"}>{r.published ? "Published" : "Hidden"}</Badge>
            </div>
            {verifier && (
              <div className="mt-3 flex flex-wrap gap-2">
                {(["publish", "unpublish", "delete"] as const).map((op) => (
                  <ActionForm key={op} action={verifyContact} submitLabel={op === "publish" ? "Verify & publish" : op === "delete" ? "Delete" : "Unpublish"} variant="secondary" inline confirmText={op === "delete" ? "Delete this contact?" : undefined}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="op" value={op} />
                  </ActionForm>
                ))}
              </div>
            )}
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
