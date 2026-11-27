import { can, requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { saveCity, saveCityVertical, saveOffice, verifyCity, verifyOffice } from "@/lib/admin/registry";
import { AdminPage, Field, Panel, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { INDIAN_STATES } from "@/config/geo";

export const metadata = { title: "Locations and offices" };

const tone = (v: string) => (v === "VERIFIED" ? "success" : v === "SUSPENDED" ? "danger" : "warning") as "success" | "danger" | "warning";

export default async function LocationsAdmin() {
  const { actor } = await requireAdmin("registry.locations.edit");
  const verifier = can(actor, "registry.locations.verify");
  const [cities, offices] = await Promise.all([
    db.serviceLocation.findMany({ orderBy: { city: "asc" }, include: { verticals: true } }),
    db.office.findMany({ orderBy: { name: "asc" }, include: { location: { select: { city: true } } } }),
  ]);
  return (
    <AdminPage
      title="City and office registry"
      description="Distinguishes corporate offices, independently operated Job Mitra hubs and service-coverage areas. Nothing appears publicly until verified with evidence and published."
    >
      <Panel title="Add a city" className="mb-8">
        <ActionForm action={saveCity} submitLabel="Add city">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="City">
              <input name="city" required className={inputCls} />
            </Field>
            <Field label="State">
              <select name="state" className={inputCls}>
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Coverage type">
              <select name="coverageType" className={inputCls}>
                <option value="NO_CLAIM">No claim (planning only)</option>
                <option value="SERVICE_AREA">Service area</option>
                <option value="PARTNER_HUB_AREA">Partner hub area</option>
              </select>
            </Field>
            <Field label="Evidence link (https)">
              <input name="evidenceUrl" type="url" className={inputCls} />
            </Field>
          </div>
        </ActionForm>
      </Panel>

      <div className="space-y-6">
        {cities.map((c) => (
          <Panel key={c.id}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-h4 font-bold">
                {c.city}, {c.state}
              </h2>
              <div className="flex flex-wrap gap-2">
                <Badge tone={tone(c.verification)}>{c.verification.replace("_", " ")}</Badge>
                <Badge tone={c.published ? "success" : "neutral"}>{c.published ? "Published" : "Not published"}</Badge>
                <Badge tone={c.indexable && c.localContent ? "info" : "neutral"}>{c.indexable && c.localContent ? "Indexable" : "Noindex"}</Badge>
              </div>
            </div>
            <details>
              <summary className="cursor-pointer text-small font-bold text-royal">Edit details (resets verification)</summary>
              <ActionForm action={saveCity} submitLabel="Save city" className="mt-3">
                <input type="hidden" name="id" value={c.id} />
                <div className="grid gap-3 md:grid-cols-3">
                  <Field label="City">
                    <input name="city" defaultValue={c.city} className={inputCls} />
                  </Field>
                  <Field label="State">
                    <select name="state" defaultValue={c.state} className={inputCls}>
                      {INDIAN_STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Coverage type">
                    <select name="coverageType" defaultValue={c.coverageType} className={inputCls}>
                      <option value="NO_CLAIM">No claim (planning only)</option>
                      <option value="SERVICE_AREA">Service area</option>
                      <option value="PARTNER_HUB_AREA">Partner hub area</option>
                    </select>
                  </Field>
                  <Field label="Centre latitude (for nearest-city match)">
                    <input name="latitude" defaultValue={c.latitude ?? ""} className={inputCls} />
                  </Field>
                  <Field label="Centre longitude">
                    <input name="longitude" defaultValue={c.longitude ?? ""} className={inputCls} />
                  </Field>
                  <Field label="Evidence link (https)">
                    <input name="evidenceUrl" defaultValue={c.evidenceUrl ?? ""} className={inputCls} />
                  </Field>
                  <Field label="Effective from">
                    <input type="date" name="effectiveFrom" defaultValue={c.effectiveFrom?.toISOString().slice(0, 10) ?? ""} className={inputCls} />
                  </Field>
                  <Field label="Effective to">
                    <input type="date" name="effectiveTo" defaultValue={c.effectiveTo?.toISOString().slice(0, 10) ?? ""} className={inputCls} />
                  </Field>
                  <label className="flex items-center gap-2 pt-5 text-small font-bold">
                    <input type="checkbox" name="indexable" defaultChecked={c.indexable} className="size-4 accent-royal" /> Allow indexing (requires unique local content)
                  </label>
                </div>
                <Field label="Approved unique local content">
                  <textarea name="localContent" rows={3} defaultValue={c.localContent ?? ""} className={inputCls} />
                </Field>
                <Field label="Internal notes">
                  <textarea name="notes" rows={2} defaultValue={c.notes ?? ""} className={inputCls} />
                </Field>
              </ActionForm>
            </details>
            {verifier && (
              <div className="mt-4 flex flex-wrap gap-2">
                {(["publish", "unpublish", "suspend"] as const).map((op) => (
                  <ActionForm key={op} action={verifyCity} submitLabel={op === "publish" ? "Verify & publish" : op === "suspend" ? "Suspend" : "Unpublish"} variant={op === "publish" ? "primary" : "secondary"} inline>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="op" value={op} />
                  </ActionForm>
                ))}
              </div>
            )}
            {c.verifiedAt && <p className="mt-2 text-caption text-ink-600">Verified {fmtDate(c.verifiedAt)}</p>}
            <h3 className="mb-2 mt-5 text-small font-bold">Service availability by vertical</h3>
            <div className="grid gap-3 lg:grid-cols-2">
              {VERTICAL_ORDER.map((v) => {
                const row = c.verticals.find((x) => x.verticalKey === v);
                return (
                  <ActionForm key={v} action={saveCityVertical} submitLabel="Save" variant="secondary" inline className="rounded-control bg-athens p-3">
                    <input type="hidden" name="locationId" value={c.id} />
                    <input type="hidden" name="verticalKey" value={v} />
                    <span className="w-full text-small font-bold">{verticals[v].shortName}</span>
                    <select name="availability" defaultValue={row?.availability ?? "UNAVAILABLE"} className={`${inputCls} w-auto`} aria-label={`${verticals[v].shortName} availability`}>
                      <option value="UNAVAILABLE">Unavailable</option>
                      <option value="LIMITED">Limited</option>
                      <option value="AVAILABLE">Available</option>
                    </select>
                    {verifier && (
                      <label className="flex items-center gap-1 text-caption">
                        <input type="checkbox" name="verified" defaultChecked={row?.verified} className="size-4 accent-royal" /> Verified
                      </label>
                    )}
                  </ActionForm>
                );
              })}
            </div>
          </Panel>
        ))}
      </div>

      <h2 className="mb-4 mt-12 text-h3 font-extrabold">Offices and Job Mitra hubs</h2>
      {cities.length > 0 && (
        <Panel title="Add an office or hub" className="mb-6">
          <ActionForm action={saveOffice} submitLabel="Add">
            <div className="grid gap-3 md:grid-cols-3">
              <Field label="Type">
                <select name="kind" className={inputCls}>
                  <option value="REGISTERED_OFFICE">Registered office</option>
                  <option value="CORPORATE_OFFICE">Corporate office</option>
                  <option value="BRANCH_OFFICE">Branch office</option>
                  <option value="JOB_MITRA_HUB">Job Mitra hub (independently operated)</option>
                </select>
              </Field>
              <Field label="Name">
                <input name="name" required className={inputCls} />
              </Field>
              <Field label="City">
                <select name="locationId" className={inputCls}>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.city}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Operator (hubs)">
                <input name="operatorName" className={inputCls} />
              </Field>
              <Field label="PIN code">
                <input name="postalCode" className={inputCls} />
              </Field>
              <Field label="Hours">
                <input name="hours" className={inputCls} />
              </Field>
              <Field label="Phone (tested)">
                <input name="phone" className={inputCls} />
              </Field>
              <Field label="Email (tested)">
                <input name="email" type="email" className={inputCls} />
              </Field>
              <Field label="Evidence link (https)">
                <input name="evidenceUrl" type="url" className={inputCls} />
              </Field>
            </div>
            <Field label="Address (one line per row)">
              <textarea name="addressLines" rows={3} required className={inputCls} />
            </Field>
            <Field label="Services (comma or line separated)">
              <textarea name="services" rows={2} className={inputCls} />
            </Field>
          </ActionForm>
        </Panel>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {offices.map((o) => (
          <Panel key={o.id}>
            <p className="font-bold">{o.name}</p>
            <p className="text-small text-ink-600">
              {o.kind.replace(/_/g, " ")} · {o.location.city}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone={tone(o.verification)}>{o.verification.replace("_", " ")}</Badge>
              <Badge tone={o.published ? "success" : "neutral"}>{o.published ? "Published" : "Not published"}</Badge>
            </div>
            {verifier && (
              <div className="mt-3 flex flex-wrap gap-2">
                {(["publish", "unpublish", "suspend"] as const).map((op) => (
                  <ActionForm key={op} action={verifyOffice} submitLabel={op === "publish" ? "Verify & publish" : op === "suspend" ? "Suspend" : "Unpublish"} variant="secondary" inline>
                    <input type="hidden" name="id" value={o.id} />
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
