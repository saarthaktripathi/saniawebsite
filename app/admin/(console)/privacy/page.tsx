import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { AdminPage, Field, Panel, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm, type ActionResult } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { PRIVACY_REQUEST_TYPES, type PrivacyRequestTypeKey } from "@/lib/validation/privacy";

export const metadata = { title: "Privacy requests" };

const STATUSES = ["RECEIVED", "IDENTITY_VERIFICATION", "IN_PROGRESS", "COMPLETED", "REJECTED"] as const;

async function updateRequest(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("privacy.manage");
  const p = z
    .object({ id: z.uuid(), status: z.enum(STATUSES), verificationNote: z.string().max(1000), resolutionNote: z.string().max(2000), identityVerified: z.enum(["on"]).optional() })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, message: "Invalid values." };
  const d = p.data;
  const req = await db.privacyRequest.findUnique({ where: { id: d.id } });
  if (!req) return { ok: false, message: "Not found." };
  const verified = Boolean(req.verifiedAt) || d.identityVerified === "on";
  // Rights requests that disclose, change or erase data are actioned only after identity verification.
  if ((d.status === "IN_PROGRESS" || d.status === "COMPLETED") && req.type !== "GRIEVANCE" && req.type !== "OTHER" && !verified) {
    return { ok: false, message: "Verify the requester's identity before acting on this request." };
  }
  await db.privacyRequest.update({
    where: { id: d.id },
    data: {
      status: d.status,
      verificationNote: d.verificationNote || null,
      resolutionNote: d.resolutionNote || null,
      verifiedAt: req.verifiedAt ?? (d.identityVerified === "on" ? new Date() : null),
      assigneeId: req.assigneeId ?? actor.id,
      closedAt: d.status === "COMPLETED" || d.status === "REJECTED" ? new Date() : null,
    },
  });
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "privacy.update", targetType: "privacy_request", targetId: d.id, metadata: { status: d.status } });
  revalidatePath("/admin/privacy");
  return { ok: true, message: "Request updated." };
}

/** Erasure: personal fields of the matching contact are overwritten; enquiry records keep only non-personal metadata. */
async function eraseContact(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("privacy.manage");
  const id = z.uuid().safeParse(fd.get("id"));
  if (!id.success) return { ok: false, message: "Invalid request." };
  const req = await db.privacyRequest.findUnique({ where: { id: id.data } });
  if (!req?.contactId || req.type !== "ERASURE" || !req.verifiedAt) return { ok: false, message: "Erasure needs a verified erasure request linked to a contact." };
  await db.$transaction([
    db.contact.update({ where: { id: req.contactId }, data: { fullName: "[erased]", email: `erased+${req.contactId}@invalid`, phone: null, erasedAt: new Date() } }),
    db.enquiry.updateMany({ where: { contactId: req.contactId }, data: { details: { erased: true } } }),
  ]);
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "privacy.erasure", targetType: "contact", targetId: req.contactId });
  revalidatePath("/admin/privacy");
  return { ok: true, message: "Personal data erased. Record any legal retention exceptions in the resolution note." };
}

type Props = { searchParams: Promise<{ q?: string }> };

export default async function PrivacyAdmin({ searchParams }: Props) {
  await requireAdmin("privacy.manage");
  const { q } = await searchParams;
  const rows = await db.privacyRequest.findMany({
    where: q ? { OR: [{ reference: q.toUpperCase() }, { email: { contains: q.toLowerCase() } }] } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return (
    <AdminPage title="Privacy requests and grievances" description="Verify identity before disclosing, correcting or erasing data. Response timelines follow qualified legal advice (setting: privacy.requestResponseDays).">
      <form method="get" className="mb-6 flex gap-3">
        <input name="q" defaultValue={q} placeholder="Reference or email" className={`${inputCls} max-w-sm`} aria-label="Search privacy requests" />
        <button className="rounded-control bg-ink px-4 text-small font-bold text-white">Search</button>
      </form>
      <div className="space-y-4">
        {rows.length === 0 && <p className="text-small text-ink-600">No requests.</p>}
        {rows.map((r) => (
          <Panel key={r.id}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold">{r.reference}</span>
              <Badge tone="info">{PRIVACY_REQUEST_TYPES[r.type as PrivacyRequestTypeKey]}</Badge>
              <Badge>{r.status.replace("_", " ")}</Badge>
              {r.verifiedAt ? <Badge tone="success">Identity verified</Badge> : <Badge tone="warning">Identity not verified</Badge>}
              {r.dueAt && r.status !== "COMPLETED" && r.status !== "REJECTED" && <Badge tone={r.dueAt < new Date() ? "danger" : "neutral"}>Due {fmtDate(r.dueAt)}</Badge>}
            </div>
            <p className="mt-2 text-small">
              {r.fullName} · {r.email} {r.contactId ? "· matches a CRM contact" : "· no matching contact"}
            </p>
            <p className="mt-2 whitespace-pre-wrap rounded-control bg-athens p-3 text-small">{r.details}</p>
            <ActionForm action={updateRequest} submitLabel="Update" className="mt-4">
              <input type="hidden" name="id" value={r.id} />
              <div className="grid gap-3 md:grid-cols-3">
                <Field label="Status">
                  <select name="status" defaultValue={r.status} className={inputCls}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Identity verification note" className="md:col-span-2">
                  <input name="verificationNote" defaultValue={r.verificationNote ?? ""} className={inputCls} />
                </Field>
              </div>
              {!r.verifiedAt && (
                <label className="flex items-center gap-2 text-small font-bold">
                  <input type="checkbox" name="identityVerified" className="size-4 accent-royal" /> Identity verified
                </label>
              )}
              <Field label="Resolution note">
                <textarea name="resolutionNote" rows={2} defaultValue={r.resolutionNote ?? ""} className={inputCls} />
              </Field>
            </ActionForm>
            {r.type === "ERASURE" && r.verifiedAt && r.contactId && (
              <ActionForm action={eraseContact} submitLabel="Erase personal data" variant="secondary" className="mt-3" confirmText="Erase this contact's personal data? This cannot be undone.">
                <input type="hidden" name="id" value={r.id} />
              </ActionForm>
            )}
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
