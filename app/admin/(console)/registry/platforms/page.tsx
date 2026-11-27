import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { savePlatform } from "@/lib/admin/registry";
import { AdminPage, Field, Panel, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { platformsMeta, platformStatusLabel } from "@/config/platforms";
import type { PlatformKey } from "@/content/types";

export const metadata = { title: "Platform registry" };

export default async function PlatformsAdmin() {
  const { actor } = await requireAdmin("registry.platforms.edit");
  const verifier = can(actor, "registry.platforms.verify");
  const rows = await db.platformRegistry.findMany({ orderBy: { key: "asc" } });
  return (
    <AdminPage title="Platform registry" description="A sign-in or download action appears on the website only when a platform is Live AND its HTTPS URL has been verified by a platform verifier (V3-044).">
      <div className="grid gap-6 lg:grid-cols-2">
        {rows.map((p) => (
          <Panel key={p.key} title={p.name}>
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge tone="info">{platformStatusLabel[p.status]}</Badge>
              <Badge tone={p.urlVerified ? "success" : "neutral"}>{p.urlVerified ? `URL verified ${fmtDate(p.urlVerifiedAt)}` : "URL not verified"}</Badge>
            </div>
            <p className="mb-3 text-caption text-ink-600">Gate: {platformsMeta[p.key as PlatformKey]?.securityGate}</p>
            <ActionForm action={savePlatform} submitLabel="Save">
              <input type="hidden" name="key" value={p.key} />
              <Field label="Release status">
                <select name="status" defaultValue={p.status} className={inputCls}>
                  {(["IN_DEVELOPMENT", "PLANNED", "PILOT", ...(verifier ? (["LIVE"] as const) : []), "SUSPENDED"] as const).map((s) => (
                    <option key={s} value={s}>
                      {platformStatusLabel[s]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Official URL (https)">
                <input name="verifiedUrl" type="url" defaultValue={p.verifiedUrl ?? ""} className={inputCls} />
              </Field>
              <Field label="Public release note">
                <input name="releaseNote" defaultValue={p.releaseNote ?? ""} maxLength={500} className={inputCls} />
              </Field>
              {verifier && (
                <label className="flex items-center gap-2 text-small font-bold">
                  <input type="checkbox" name="urlVerified" defaultChecked={p.urlVerified} className="size-4 accent-royal" /> I have verified this URL is official and working
                </label>
              )}
            </ActionForm>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
