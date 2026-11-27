import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { saveSocial, verifySocial } from "@/lib/admin/registry";
import { AdminPage, Field, Panel, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";

export const metadata = { title: "Social accounts" };

export default async function SocialAdmin() {
  const { actor } = await requireAdmin("registry.social.edit");
  const verifier = can(actor, "registry.social.verify");
  const rows = await db.socialAccount.findMany({ orderBy: [{ scope: "asc" }, { platform: "asc" }] });
  return (
    <AdminPage title="Official social accounts" description="Only accounts whose ownership has been confirmed may be published. Never add placeholder or unofficial handles (workbook App & Social Registry).">
      <Panel title="Add an account" className="mb-8">
        <ActionForm action={saveSocial} submitLabel="Add account">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Platform">
              <select name="platform" className={inputCls}>
                {["LINKEDIN", "INSTAGRAM", "FACEBOOK", "YOUTUBE", "X", "OTHER"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Field>
            <Field label="Scope">
              <select name="scope" className={inputCls}>
                <option value="corporate">Corporate</option>
                {VERTICAL_ORDER.map((v) => (
                  <option key={v} value={v}>
                    {verticals[v].shortName}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Official URL (https)">
              <input name="url" type="url" required className={inputCls} />
            </Field>
            <Field label="Link label">
              <input name="label" required placeholder="LinkedIn" className={inputCls} />
            </Field>
          </div>
        </ActionForm>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        {rows.length === 0 && <p className="text-small text-ink-600">No social accounts registered yet.</p>}
        {rows.map((r) => (
          <Panel key={r.id}>
            <p className="font-bold">
              {r.label} · {r.scope}
            </p>
            <p className="break-all text-small">{r.url}</p>
            <div className="mt-2 flex gap-2">
              <Badge tone={r.verified ? "success" : "warning"}>{r.verified ? "Verified" : "Not verified"}</Badge>
              <Badge tone={r.published ? "success" : "neutral"}>{r.published ? "Published" : "Hidden"}</Badge>
            </div>
            {verifier && (
              <div className="mt-3 flex flex-wrap gap-2">
                {(["publish", "unpublish", "delete"] as const).map((op) => (
                  <ActionForm key={op} action={verifySocial} submitLabel={op === "publish" ? "Verify & publish" : op === "delete" ? "Delete" : "Unpublish"} variant="secondary" inline>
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
