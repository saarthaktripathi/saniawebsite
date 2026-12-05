"use client";

import { useRef, useState, type FormEvent } from "react";
import { PRIVACY_REQUEST_TYPES, privacyRequestSchema, type PrivacyRequestTypeKey } from "@/lib/validation/privacy";
import { fieldErrors } from "@/lib/validation/enquiry";
import { Button } from "@/components/ui/button";
import { FieldShell, inputClass } from "./field";

type State = { kind: "idle" } | { kind: "submitting" } | { kind: "done"; reference: string } | { kind: "error"; message: string };

/** Data-rights request / grievance form. `fixedType` locks the type (grievance page). */
export function PrivacyRequestForm({ fixedType }: { fixedType?: PrivacyRequestTypeKey }) {
  const [v, setV] = useState<Record<string, string>>({ type: fixedType ?? "" });
  const [declaration, setDeclaration] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<State>({ kind: "idle" });
  const key = useRef<{ k: string; body: string } | null>(null);
  const live = useRef<HTMLDivElement>(null);
  const set = (n: string, val: string) => setV((x) => ({ ...x, [n]: val }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (state.kind === "submitting") return;
    const body = { ...v, declaration, website_confirm: v.website_confirm ?? "" };
    const check = privacyRequestSchema.safeParse(body);
    if (!check.success) {
      setErrors(fieldErrors(check.error));
      setState({ kind: "error", message: "Please correct the highlighted fields." });
      requestAnimationFrame(() => live.current?.focus());
      return;
    }
    setErrors({});
    const json = JSON.stringify(body);
    if (!key.current || key.current.body !== json) key.current = { k: crypto.randomUUID().replace(/-/g, ""), body: json };
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/api/v1/privacy-requests", { method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": key.current.k }, body: json });
      const data = (await res.json().catch(() => ({}))) as { reference?: string; message?: string; fields?: Record<string, string> };
      if ((res.status === 201 || res.status === 200) && data.reference) setState({ kind: "done", reference: data.reference });
      else {
        if (data.fields) setErrors(data.fields);
        setState({ kind: "error", message: data.message ?? "Your request could not be submitted. Please try again." });
      }
    } catch {
      setState({ kind: "error", message: "We could not reach the server. Your request has not been submitted." });
    }
    requestAnimationFrame(() => live.current?.focus());
  }

  if (state.kind === "done") {
    return (
      <div ref={live} tabIndex={-1} role="status" className="rounded-card bg-surface p-8 shadow-card">
        <p className="text-h4 font-bold">Your request has been recorded</p>
        <p className="mt-2 text-body">
          Reference: <strong className="font-mono">{state.reference}</strong>
        </p>
        <p className="mt-2 text-small text-fg-muted">We may contact you to verify your identity before acting on the request. Please keep this reference.</p>
      </div>
    );
  }

  const err = (n: string) => errors[n];
  return (
    <form noValidate onSubmit={onSubmit} className="rounded-card bg-surface p-6 shadow-card md:p-10" aria-label={fixedType === "GRIEVANCE" ? "Grievance form" : "Data rights request form"}>
      <div ref={live} tabIndex={-1} aria-live="assertive" className="focus:outline-none">
        {state.kind === "error" && (
          <p role="alert" className="mb-6 rounded-control border-l-4 border-danger bg-danger-bg p-4 font-bold text-danger">
            {state.message}
          </p>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {!fixedType && (
          <FieldShell id="p-type" label="Request type" required error={err("type")} wide>
            <select id="p-type" value={v.type ?? ""} onChange={(e) => set("type", e.target.value)} aria-invalid={err("type") ? true : undefined} aria-describedby={err("type") ? "p-type-err" : undefined} className={inputClass(!!err("type"))}>
              <option value="">Select…</option>
              {(Object.keys(PRIVACY_REQUEST_TYPES) as PrivacyRequestTypeKey[])
                .filter((k) => k !== "GRIEVANCE")
                .map((k) => (
                  <option key={k} value={k}>
                    {PRIVACY_REQUEST_TYPES[k]}
                  </option>
                ))}
            </select>
          </FieldShell>
        )}
        <FieldShell id="p-fullName" label="Full name" required error={err("fullName")}>
          <input id="p-fullName" autoComplete="name" value={v.fullName ?? ""} onChange={(e) => set("fullName", e.target.value)} aria-invalid={err("fullName") ? true : undefined} aria-describedby={err("fullName") ? "p-fullName-err" : undefined} className={inputClass(!!err("fullName"))} />
        </FieldShell>
        <FieldShell id="p-email" label="Email used with Sania" required error={err("email")}>
          <input id="p-email" type="email" autoComplete="email" value={v.email ?? ""} onChange={(e) => set("email", e.target.value)} aria-invalid={err("email") ? true : undefined} aria-describedby={err("email") ? "p-email-err" : undefined} className={inputClass(!!err("email"))} />
        </FieldShell>
        <FieldShell id="p-phone" label="Phone number" error={err("phone")}>
          <input id="p-phone" type="tel" autoComplete="tel" value={v.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className={inputClass(!!err("phone"))} />
        </FieldShell>
        <FieldShell id="p-ref" label="Existing reference" error={err("existingReference")}>
          <input id="p-ref" value={v.existingReference ?? ""} onChange={(e) => set("existingReference", e.target.value)} className={inputClass(false)} />
        </FieldShell>
        <FieldShell id="p-details" label={fixedType === "GRIEVANCE" ? "Describe your grievance" : "Describe your request"} required error={err("details")} wide>
          <textarea id="p-details" rows={6} maxLength={3000} value={v.details ?? ""} onChange={(e) => set("details", e.target.value)} aria-invalid={err("details") ? true : undefined} aria-describedby={err("details") ? "p-details-err" : undefined} className={inputClass(!!err("details"))} />
        </FieldShell>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="p-website-confirm">Leave empty</label>
        <input id="p-website-confirm" tabIndex={-1} autoComplete="off" value={v.website_confirm ?? ""} onChange={(e) => set("website_confirm", e.target.value)} />
      </div>
      <div className="mt-6 flex gap-3 rounded-control bg-surface-2 p-4">
        <input id="p-decl" type="checkbox" checked={declaration} onChange={(e) => setDeclaration(e.target.checked)} aria-invalid={err("declaration") ? true : undefined} aria-describedby={err("declaration") ? "p-decl-err" : undefined} className="mt-1 size-5 shrink-0 accent-royal" />
        <div>
          <label htmlFor="p-decl" className="text-small">
            I confirm this request concerns my own personal data, or that I am authorized to act for the person concerned. I understand Sania may verify my identity. <span aria-hidden>*</span>
          </label>
          {err("declaration") && (
            <p id="p-decl-err" className="mt-1 text-small font-semibold text-danger">
              {err("declaration")}
            </p>
          )}
        </div>
      </div>
      <Button type="submit" size="lg" className="mt-6" disabled={state.kind === "submitting"}>
        {state.kind === "submitting" ? "Submitting…" : fixedType === "GRIEVANCE" ? "Submit grievance" : "Submit request"}
      </Button>
    </form>
  );
}
