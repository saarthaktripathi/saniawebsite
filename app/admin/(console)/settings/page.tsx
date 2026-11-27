import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { SETTINGS, SETTING_DEFAULTS, getSetting, type SettingKey } from "@/lib/settings";
import { env } from "@/lib/env";
import { indexingEnabled, isPreview } from "@/lib/site";
import { aiEnabled } from "@/lib/ai/service";
import { AdminPage, Field, Panel, inputCls } from "@/components/admin/ui";
import { ActionForm, type ActionResult } from "@/components/admin/action-form";

export const metadata = { title: "System settings" };

async function saveSetting(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("settings.manage");
  const key = String(fd.get("key")) as SettingKey;
  if (!Object.hasOwn(SETTINGS, key)) return { ok: false, message: "Unknown setting." };
  let value: unknown;
  try {
    value = JSON.parse(String(fd.get("value")));
  } catch {
    return { ok: false, message: "Value must be valid JSON." };
  }
  const parsed = SETTINGS[key].safeParse(value);
  if (!parsed.success) return { ok: false, message: `Invalid value: ${parsed.error.issues[0]?.message}` };
  await db.systemSetting.upsert({ where: { key }, create: { key, value: parsed.data as object, updatedById: actor.id }, update: { value: parsed.data as object, updatedById: actor.id } });
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "settings.update", targetType: "setting", targetId: key });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Setting saved." };
}

export default async function SettingsPage() {
  await requireAdmin("settings.manage");
  const keys = Object.keys(SETTINGS) as SettingKey[];
  const values = await Promise.all(keys.map((k) => getSetting(db, k)));
  const e = env();
  return (
    <AdminPage title="System configuration" description="Operational settings stored in the database. Deployment-level switches (indexing, email provider, AI) are environment variables changed through the release process.">
      <Panel title="Deployment switches (read-only)" className="mb-8">
        <dl className="grid gap-2 text-small sm:grid-cols-2">
          <div>
            <dt className="font-bold">Release stage</dt>
            <dd>{isPreview() ? "Preview (banner shown, indexing blocked)" : "Production"}</dd>
          </div>
          <div>
            <dt className="font-bold">Search indexing</dt>
            <dd>{indexingEnabled() ? "Enabled" : "Disabled"}</dd>
          </div>
          <div>
            <dt className="font-bold">Email provider</dt>
            <dd>{e.EMAIL_PROVIDER}</dd>
          </div>
          <div>
            <dt className="font-bold">MFA required</dt>
            <dd>{e.MFA_REQUIRED ? "Yes" : "No (development only)"}</dd>
          </div>
          <div>
            <dt className="font-bold">AI assistance</dt>
            <dd>{aiEnabled() ? `Enabled (${e.AI_MODEL})` : "Disabled"}</dd>
          </div>
          <div>
            <dt className="font-bold">Ops alert mailbox</dt>
            <dd>{e.OPS_ALERT_EMAIL ? "Configured" : "Not configured — fallback alerts are skipped"}</dd>
          </div>
        </dl>
      </Panel>
      <div className="space-y-6">
        {keys.map((k, i) => (
          <Panel key={k} title={k}>
            <ActionForm action={saveSetting} submitLabel="Save">
              <input type="hidden" name="key" value={k} />
              <Field label="Value (JSON)">
                <textarea name="value" rows={k === "crm.businessHours" ? 8 : 2} defaultValue={JSON.stringify(values[i], null, 2)} className={`${inputCls} font-mono`} />
              </Field>
              <p className="text-caption text-ink-600">Default: {JSON.stringify(SETTING_DEFAULTS[k])}</p>
            </ActionForm>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
