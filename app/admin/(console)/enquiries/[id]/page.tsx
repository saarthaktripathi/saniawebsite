import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ENQUIRY_READ_PERMISSIONS, can, requireAnyPermission } from "@/lib/auth/session";
import { getEnquiryForActor, categoryLabel } from "@/lib/crm/admin-service";
import { db } from "@/lib/database/client";
import { AdminPage, Field, Panel, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { FORMS_BY_KEY } from "@/config/forms";
import { DEPARTMENTS, type DepartmentKey } from "@/config/departments";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { aiEnabled } from "@/lib/ai/service";
import { addNoteAction, applicationAction, assignAction, handoffAction, referralAction, respondHandoffAction, updateEnquiryAction } from "../actions";
import { requestAiSuggestionAction, reviewAiSuggestionAction } from "../ai-actions";

export const metadata = { title: "Enquiry" };

const STATUSES = ["NEW", "ASSIGNED", "IN_REVIEW", "CONTACTED", "QUALIFIED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REJECTED"];
const NEXT_APP: Record<string, string[]> = {
  SUBMITTED: ["UNDER_REVIEW", "DECLINED", "WITHDRAWN"],
  UNDER_REVIEW: ["DUE_DILIGENCE", "DECLINED", "WITHDRAWN"],
  DUE_DILIGENCE: ["AGREEMENT_PENDING", "DECLINED", "WITHDRAWN"],
  AGREEMENT_PENDING: ["APPROVED", "DECLINED", "WITHDRAWN"],
};

type Props = { params: Promise<{ id: string }> };

export default async function EnquiryDetail({ params }: Props) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { actor, ctx } = await requireAnyPermission(ENQUIRY_READ_PERMISSIONS);
  const e = await getEnquiryForActor(actor, id, ctx);
  if (!e) notFound();

  const form = FORMS_BY_KEY[e.categoryKey];
  const details = e.details as Record<string, unknown>;
  const members = can(actor, "enquiry.assign")
    ? await db.departmentMember.findMany({ where: { departmentKey: e.departmentKey, user: { isActive: true } }, select: { user: { select: { id: true, name: true } } } })
    : [];
  const pending = e.assignments.filter((a) => a.state === "PENDING");
  const latestMarketing = e.consents.find((c) => c.purpose === "MARKETING");
  const dept = DEPARTMENTS[e.departmentKey as DepartmentKey]?.name ?? e.departmentKey;

  return (
    <AdminPage
      title={e.reference}
      description={`${categoryLabel(e.categoryKey)} · ${dept} · received ${fmtDate(e.submittedAt)}`}
      actions={
        <Link href="/admin/enquiries" className="text-small font-bold text-royal underline">
          ← All enquiries
        </Link>
      }
    >
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone="info">{e.status.replace("_", " ")}</Badge>
        <Badge>{e.priority}</Badge>
        {e.routingState === "FALLBACK" && <Badge tone="danger">Fallback queue — department has no active owner</Badge>}
        {e.restricted && <Badge tone="warning">Restricted record</Badge>}
        {e.possibleDuplicateOfId && (
          <Link href={`/admin/enquiries/${e.possibleDuplicateOfId}`}>
            <Badge>Possible duplicate — view original</Badge>
          </Link>
        )}
        {e.referredFrom && (
          <Link href={`/admin/enquiries/${e.referredFrom.id}`}>
            <Badge>Referred from {e.referredFrom.reference}</Badge>
          </Link>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Panel title="Contact">
            <dl className="grid gap-3 text-small sm:grid-cols-2">
              <div>
                <dt className="font-bold">Name</dt>
                <dd>{e.contact.erasedAt ? "[erased]" : e.contact.fullName}</dd>
              </div>
              <div>
                <dt className="font-bold">Email</dt>
                <dd className="break-all">{e.contact.erasedAt ? "[erased]" : e.contact.email}</dd>
              </div>
              <div>
                <dt className="font-bold">Phone</dt>
                <dd>{e.contact.erasedAt ? "[erased]" : (e.contact.phone ?? "—")}</dd>
              </div>
              <div>
                <dt className="font-bold">Organization</dt>
                <dd>{e.organization?.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="font-bold">City</dt>
                <dd>{e.city ?? "—"}</dd>
              </div>
              <div>
                <dt className="font-bold">Source</dt>
                <dd className="font-mono text-caption">{e.sourcePath}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Enquiry details">
            <dl className="grid gap-3 text-small sm:grid-cols-2">
              {(form?.fields ?? []).map((f) => (
                <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                  <dt className="font-bold">{f.label}</dt>
                  {/* Rendered as text (React-escaped); submitted content is never interpreted as HTML. */}
                  <dd className="whitespace-pre-wrap">{details[f.name] == null || details[f.name] === "" ? "—" : String(details[f.name])}</dd>
                </div>
              ))}
              {typeof details.referralNote === "string" && (
                <div className="sm:col-span-2">
                  <dt className="font-bold">Referral note</dt>
                  <dd className="whitespace-pre-wrap">{details.referralNote}</dd>
                </div>
              )}
            </dl>
          </Panel>

          {e.application && (
            <Panel title="Partnership application review">
              <p className="text-small">
                Status: <strong>{e.application.status.replace("_", " ")}</strong>
                {e.application.decisionAt && ` · decided ${fmtDate(e.application.decisionAt)}`}
              </p>
              {e.application.decisionNote && <p className="mt-2 text-small text-ink-700">Decision note: {e.application.decisionNote}</p>}
              <p className="mt-2 text-caption text-ink-600">Applications are never approved automatically. Approval is possible only after the agreement stage, by an authorized decision-maker, with a recorded reason.</p>
              {can(actor, "partnership.review") && NEXT_APP[e.application.status] && (
                <ActionForm action={applicationAction} submitLabel="Move application" className="mt-4">
                  <input type="hidden" name="id" value={e.id} />
                  <Field label="Next stage">
                    <select name="next" className={inputCls} required>
                      {NEXT_APP[e.application.status]!.filter((s) => (s === "APPROVED" || s === "DECLINED" ? can(actor, "partnership.decide") : true)).map((s) => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Note (required for decisions)">
                    <textarea name="note" rows={3} className={inputCls} maxLength={2000} />
                  </Field>
                </ActionForm>
              )}
            </Panel>
          )}

          {can(actor, "enquiry.update") && (
            <Panel title="Internal notes">
              <ActionForm action={addNoteAction} submitLabel="Add note">
                <input type="hidden" name="id" value={e.id} />
                <Field label="New note (internal only)">
                  <textarea name="body" rows={3} required maxLength={4000} className={inputCls} />
                </Field>
              </ActionForm>
            </Panel>
          )}
          {e.notes.length > 0 && (
            <Panel title="Notes">
              <ul className="space-y-3 text-small">
                {e.notes.map((n) => (
                  <li key={n.id} className="rounded-control bg-athens p-3">
                    <p className="whitespace-pre-wrap">{n.body}</p>
                    <p className="mt-1 text-caption text-ink-600">
                      {n.author.name} · {fmtDate(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="Activity history">
            <ol className="space-y-2 text-small">
              {e.activities.map((a) => (
                <li key={a.id} className="flex flex-wrap justify-between gap-2 border-b border-ink-100 pb-2">
                  <span>
                    <span className="font-mono text-caption">{a.type}</span>
                    {a.actor && <span className="text-ink-600"> · {a.actor.name}</span>}
                  </span>
                  <span className="text-caption text-ink-600">{fmtDate(a.createdAt)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          {can(actor, "enquiry.update") && (
            <Panel title="Status, priority and follow-up">
              <ActionForm action={updateEnquiryAction} submitLabel="Save">
                <input type="hidden" name="id" value={e.id} />
                <Field label="Status">
                  <select name="status" defaultValue={e.status} className={inputCls}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Priority">
                  <select name="priority" defaultValue={e.priority} className={inputCls}>
                    {["LOW", "NORMAL", "HIGH", "URGENT"].map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Follow-up date">
                  <input type="date" name="followUpAt" defaultValue={e.followUpAt?.toISOString().slice(0, 10) ?? ""} className={inputCls} />
                </Field>
              </ActionForm>
              {e.firstResponseDueAt && <p className="mt-3 text-caption text-ink-600">First response due: {fmtDate(e.firstResponseDueAt)}</p>}
            </Panel>
          )}

          {can(actor, "enquiry.assign") && (
            <Panel title="Assignment">
              <p className="mb-3 text-small">Current: {e.assignee?.name ?? "Unassigned"}</p>
              {members.length ? (
                <ActionForm action={assignAction} submitLabel="Assign">
                  <input type="hidden" name="id" value={e.id} />
                  <Field label="Assign to (department members)">
                    <select name="assigneeId" defaultValue={e.assignee?.id ?? ""} className={inputCls}>
                      <option value="">Unassigned</option>
                      {members.map((m) => (
                        <option key={m.user.id} value={m.user.id}>
                          {m.user.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </ActionForm>
              ) : (
                <p className="text-caption text-ink-600">This department has no members yet. Add members in Departments.</p>
              )}
            </Panel>
          )}

          {can(actor, "enquiry.assign") && (
            <Panel title="Hand off to another department">
              {pending.map((p) => (
                <div key={p.id} className="mb-4 rounded-control bg-athens p-3 text-small">
                  <p>
                    Pending handoff to <strong>{DEPARTMENTS[p.toDepartment as DepartmentKey]?.name ?? p.toDepartment}</strong>
                    {p.reason ? ` — ${p.reason}` : ""}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <ActionForm action={respondHandoffAction} submitLabel="Accept" inline>
                      <input type="hidden" name="assignmentId" value={p.id} />
                      <input type="hidden" name="enquiryId" value={e.id} />
                      <input type="hidden" name="decision" value="accept" />
                    </ActionForm>
                    <ActionForm action={respondHandoffAction} submitLabel="Reject" variant="secondary" inline>
                      <input type="hidden" name="assignmentId" value={p.id} />
                      <input type="hidden" name="enquiryId" value={e.id} />
                      <input type="hidden" name="decision" value="reject" />
                    </ActionForm>
                  </div>
                </div>
              ))}
              <ActionForm action={handoffAction} submitLabel="Request handoff">
                <input type="hidden" name="id" value={e.id} />
                <Field label="Receiving department">
                  <select name="toDepartment" className={inputCls}>
                    {(Object.keys(DEPARTMENTS) as DepartmentKey[])
                      .filter((d) => d !== e.departmentKey)
                      .map((d) => (
                        <option key={d} value={d}>
                          {DEPARTMENTS[d].name}
                        </option>
                      ))}
                  </select>
                </Field>
                <Field label="Reason">
                  <input name="reason" required maxLength={500} className={inputCls} />
                </Field>
              </ActionForm>
            </Panel>
          )}

          {can(actor, "enquiry.referral") && (
            <Panel title="Refer to another vertical">
              <ActionForm action={referralAction} submitLabel="Create referral">
                <input type="hidden" name="id" value={e.id} />
                <Field label="Target vertical">
                  <select name="target" className={inputCls}>
                    {VERTICAL_ORDER.filter((v) => v !== e.verticalKey).map((v) => (
                      <option key={v} value={v}>
                        {verticals[v].name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Note for the receiving team">
                  <textarea name="note" rows={2} maxLength={1000} className={inputCls} />
                </Field>
                <label className="flex gap-2 text-small">
                  <input type="checkbox" name="consent" className="mt-1 size-4 accent-royal" />
                  The client agreed to be contacted about this related service.
                </label>
              </ActionForm>
              <p className="mt-2 text-caption text-ink-600">A referral creates a separate enquiry; form details are not copied.</p>
            </Panel>
          )}

          <Panel title="Consent records">
            <ul className="space-y-2 text-caption">
              {e.consents.map((c) => (
                <li key={c.id}>
                  <strong>{c.purpose}</strong>: {c.granted ? "granted" : "not granted"} · {c.noticeVersion} · {fmtDate(c.capturedAt)}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-caption text-ink-600">Marketing at submission: {latestMarketing?.granted ? "opted in" : "not opted in"}. The contact&apos;s latest ledger entry governs sending.</p>
          </Panel>

          {can(actor, "ai.use") && (
            <Panel title="AI-assisted suggestion">
              {aiEnabled() ? (
                <ActionForm action={requestAiSuggestionAction} submitLabel="Suggest classification & summary" variant="secondary">
                  <input type="hidden" name="id" value={e.id} />
                </ActionForm>
              ) : (
                <p className="text-caption text-ink-600">AI assistance is disabled (no approved provider configured).</p>
              )}
              {e.aiRecommendations.map((r) => (
                <div key={r.id} className="mt-4 rounded-control bg-athens p-3 text-small">
                  <p className="text-caption font-bold">
                    {r.kind} · {r.provider} · {r.status}
                  </p>
                  <pre className="mt-1 whitespace-pre-wrap font-sans text-caption">{JSON.stringify(r.output, null, 2)}</pre>
                  {r.status === "PROPOSED" && (
                    <div className="mt-2 flex gap-2">
                      <ActionForm action={reviewAiSuggestionAction} submitLabel="Mark useful" inline>
                        <input type="hidden" name="recId" value={r.id} />
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="decision" value="ACCEPTED" />
                      </ActionForm>
                      <ActionForm action={reviewAiSuggestionAction} submitLabel="Reject" variant="secondary" inline>
                        <input type="hidden" name="recId" value={r.id} />
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="decision" value="REJECTED" />
                      </ActionForm>
                    </div>
                  )}
                </div>
              ))}
              <p className="mt-2 text-caption text-ink-600">Suggestions are advisory only and never change the enquiry automatically.</p>
            </Panel>
          )}
        </div>
      </div>
    </AdminPage>
  );
}
