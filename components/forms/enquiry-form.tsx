"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { FieldDef, FormDef } from "@/config/forms";
import { enquirySchema, fieldErrors } from "@/lib/validation/enquiry";
import { Button } from "@/components/ui/button";
import { FieldShell, inputClass } from "./field";

type Status = { kind: "idle" } | { kind: "submitting" } | { kind: "error"; message: string } | { kind: "unavailable"; message: string };

const NOTICE_LINKS = {
  corporate: { href: "/privacy-policy", label: "Privacy Notice" },
  candidates: { href: "/privacy/candidates", label: "Candidate Privacy Notice" },
  partners: { href: "/privacy/partners", label: "Partner Privacy Notice" },
  students: { href: "/privacy/students", label: "Student Privacy Notice" },
  workforce: { href: "/privacy/workforce", label: "Workforce Privacy Notice" },
} as const;

function newKey(): string {
  return crypto.randomUUID().replace(/-/g, "");
}

export function EnquiryForm({ form, defaults = {} }: { form: FormDef; defaults?: Record<string, string> }) {
  const router = useRouter();
  const schema = useMemo(() => enquirySchema(form), [form]);
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [notice, setNotice] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const summaryRef = useRef<HTMLDivElement>(null);
  const attempt = useRef<{ key: string; body: string } | null>(null);
  const [utm, setUtm] = useState<Record<string, string> | undefined>(undefined);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const u: Record<string, string> = {};
    for (const k of ["source", "medium", "campaign"]) {
      const v = p.get(`utm_${k}`);
      if (v) u[k] = v.slice(0, 100);
    }
    // Reading the URL is an external system sync; it runs once after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(u).length) setUtm(u);
    // /security links here with ?concern=security to preselect the report type.
    if (form.key === "support" && p.get("concern") === "security") {
      setValues((v) => ({ ...v, "d.concernType": "Security vulnerability report" }));
    }
  }, [form.key]);

  const set = (name: string, value: string) => setValues((v) => ({ ...v, [name]: value }));

  function payload() {
    const details: Record<string, unknown> = {};
    for (const f of form.fields) details[f.name] = values[`d.${f.name}`] ?? "";
    return {
      formKey: form.key,
      fullName: values.fullName ?? "",
      email: values.email ?? "",
      phone: values.phone ?? "",
      organization: form.organization === "hidden" ? undefined : (values.organization ?? ""),
      city: values.city ?? "",
      details,
      noticeAcknowledged: notice,
      marketingOptIn: marketing,
      sourcePath: form.path,
      utm,
      website_confirm: values.website_confirm ?? "",
    };
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status.kind === "submitting") return; // double-submit guard
    const body = payload();
    const check = schema.safeParse(body);
    if (!check.success) {
      setErrors(fieldErrors(check.error));
      setStatus({ kind: "error", message: "Please correct the highlighted fields." });
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setErrors({});
    const json = JSON.stringify(body);
    // Same body → same key (safe retry after a network error); changed body → new key.
    if (!attempt.current || attempt.current.body !== json) attempt.current = { key: newKey(), body: json };
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch("/api/v1/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": attempt.current.key },
        body: json,
      });
      const data = (await res.json().catch(() => ({}))) as { reference?: string; token?: string; message?: string; fields?: Record<string, string> };
      if ((res.status === 201 || res.status === 200) && data.reference && data.token) {
        router.push(`/enquiry/confirmation?ref=${encodeURIComponent(data.reference)}&t=${encodeURIComponent(data.token)}`);
        return;
      }
      if (res.status === 422 && data.fields) {
        setErrors(data.fields);
        setStatus({ kind: "error", message: data.message ?? "Please correct the highlighted fields." });
      } else if (res.status === 503 || res.status >= 500) {
        setStatus({ kind: "unavailable", message: data.message ?? "We could not save your enquiry. Nothing was submitted — please try again." });
      } else {
        setStatus({ kind: "error", message: data.message ?? "Your enquiry could not be submitted. Please try again." });
        if (res.status === 409) attempt.current = null;
      }
    } catch {
      setStatus({ kind: "unavailable", message: "We could not reach the server. Your enquiry has not been submitted — please check your connection and try again." });
    }
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  const err = (name: string) => errors[name];
  const notice_ = NOTICE_LINKS[form.notice];
  const errorList = Object.entries(errors);

  function renderField(f: FieldDef) {
    const name = `d.${f.name}`;
    const id = `f-${f.name}`;
    const e = err(`details.${f.name}`);
    const common = {
      id,
      name,
      required: f.required,
      "aria-invalid": e ? true : undefined,
      "aria-describedby": [f.help ? `${id}-help` : "", e ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined,
      value: values[name] ?? "",
    } as const;
    return (
      <FieldShell key={f.name} id={id} label={f.label} required={f.required} help={f.help} error={e} wide={f.type === "textarea"}>
        {f.type === "select" ? (
          <select {...common} onChange={(ev) => set(name, ev.target.value)} className={inputClass(!!e)}>
            <option value="">Select…</option>
            {f.options?.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ) : f.type === "textarea" ? (
          <textarea {...common} rows={5} maxLength={f.maxLength} onChange={(ev) => set(name, ev.target.value)} className={inputClass(!!e)} />
        ) : (
          <input
            {...common}
            type={f.type}
            inputMode={f.type === "number" ? "numeric" : undefined}
            min={f.type === "number" ? f.min : f.type === "date" && f.futureOnly ? new Date().toISOString().slice(0, 10) : undefined}
            max={f.type === "number" ? f.max : undefined}
            maxLength={f.maxLength}
            placeholder={f.placeholder}
            onChange={(ev) => set(name, ev.target.value)}
            className={inputClass(!!e)}
          />
        )}
      </FieldShell>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} aria-labelledby="enquiry-form-title" className="rounded-card bg-white p-5 shadow-card sm:p-6 md:p-10">
      <h2 id="enquiry-form-title" className="text-h3 font-extrabold">
        {form.title}
      </h2>
      <p className="mt-2 text-small text-ink-600">
        Fields marked <span aria-hidden>*</span>
        <span className="sr-only">with an asterisk</span> are required.
      </p>

      <div ref={summaryRef} tabIndex={-1} aria-live="assertive" className="focus:outline-none">
        {status.kind === "error" && (
          <div role="alert" className="mt-6 rounded-control border-l-4 border-danger bg-danger-bg p-4">
            <p className="font-bold text-danger">{status.message}</p>
            {errorList.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-small">
                {errorList.map(([k, m]) => (
                  <li key={k}>
                    <a href={`#f-${k.replace(/^details\./, "")}`} className="underline">
                      {m}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {status.kind === "unavailable" && (
          <div role="alert" className="mt-6 rounded-control border-l-4 border-danger bg-danger-bg p-4">
            <p className="font-bold text-danger">Not submitted</p>
            <p className="mt-1 text-small">{status.message}</p>
          </div>
        )}
      </div>

      <fieldset className="mt-8">
        <legend className="text-h4 font-bold">Your details</legend>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <FieldShell id="f-fullName" label="Full name" required error={err("fullName")}>
            <input id="f-fullName" name="fullName" autoComplete="name" required aria-invalid={err("fullName") ? true : undefined} aria-describedby={err("fullName") ? "f-fullName-err" : undefined} value={values.fullName ?? ""} onChange={(e) => set("fullName", e.target.value)} className={inputClass(!!err("fullName"))} />
          </FieldShell>
          <FieldShell id="f-email" label={form.emailLabel} required error={err("email")}>
            <input id="f-email" name="email" type="email" autoComplete="email" required aria-invalid={err("email") ? true : undefined} aria-describedby={err("email") ? "f-email-err" : undefined} value={values.email ?? ""} onChange={(e) => set("email", e.target.value)} className={inputClass(!!err("email"))} />
          </FieldShell>
          <FieldShell id="f-phone" label="Phone number" required error={err("phone")} help="Indian mobile numbers can be entered without +91.">
            <input id="f-phone" name="phone" type="tel" autoComplete="tel" required aria-invalid={err("phone") ? true : undefined} aria-describedby={["f-phone-help", err("phone") ? "f-phone-err" : ""].filter(Boolean).join(" ")} value={values.phone ?? ""} onChange={(e) => set("phone", e.target.value)} className={inputClass(!!err("phone"))} />
          </FieldShell>
          {form.organization !== "hidden" && (
            <FieldShell id="f-organization" label={form.organizationLabel ?? "Organization"} required={form.organization === "required"} error={err("organization")}>
              <input id="f-organization" name="organization" autoComplete="organization" required={form.organization === "required"} aria-invalid={err("organization") ? true : undefined} aria-describedby={err("organization") ? "f-organization-err" : undefined} value={values.organization ?? ""} onChange={(e) => set("organization", e.target.value)} className={inputClass(!!err("organization"))} />
            </FieldShell>
          )}
          <FieldShell id="f-city" label="Your city" required error={err("city")}>
            <input id="f-city" name="city" autoComplete="address-level2" required aria-invalid={err("city") ? true : undefined} aria-describedby={err("city") ? "f-city-err" : undefined} value={values.city ?? ""} onChange={(e) => set("city", e.target.value)} className={inputClass(!!err("city"))} />
          </FieldShell>
        </div>
      </fieldset>

      <fieldset className="mt-10">
        <legend className="text-h4 font-bold">About your enquiry</legend>
        <div className="mt-4 grid gap-5 md:grid-cols-2">{form.fields.map(renderField)}</div>
      </fieldset>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="f-website-confirm">Leave this field empty</label>
        <input id="f-website-confirm" name="website_confirm" tabIndex={-1} autoComplete="off" value={values.website_confirm ?? ""} onChange={(e) => set("website_confirm", e.target.value)} />
      </div>

      <fieldset className="mt-10 space-y-4 rounded-control bg-athens p-5">
        <legend className="sr-only">Privacy and communication choices</legend>
        <div className="flex gap-3">
          <input
            id="f-notice"
            type="checkbox"
            checked={notice}
            onChange={(e) => setNotice(e.target.checked)}
            required
            aria-invalid={err("noticeAcknowledged") ? true : undefined}
            aria-describedby={err("noticeAcknowledged") ? "f-notice-err" : undefined}
            className="mt-1 size-5 shrink-0 accent-royal"
          />
          <div>
            <label htmlFor="f-notice" className="text-small">
              I have read the{" "}
              <Link href={notice_.href} target="_blank" className="font-bold text-royal underline">
                {notice_.label}
                <span className="sr-only"> (opens in a new tab)</span>
              </Link>{" "}
              and agree that Sania Job Bowl may use these details to respond to this enquiry. <span aria-hidden>*</span>
            </label>
            {err("noticeAcknowledged") && (
              <p id="f-notice-err" className="mt-1 text-small font-semibold text-danger">
                {err("noticeAcknowledged")}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-3">
          <input id="f-marketing" type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-1 size-5 shrink-0 accent-royal" />
          <label htmlFor="f-marketing" className="text-small">
            Optional: I would like to receive occasional updates about Sania services by email. You can withdraw this at any time on the{" "}
            <Link href="/privacy/choices" className="font-bold text-royal underline">
              communication preferences
            </Link>{" "}
            page.
          </label>
        </div>
      </fieldset>

      {form.disclosure && <p className="mt-6 rounded-control border-l-4 border-flamingo-700 bg-danger-bg p-4 text-small">{form.disclosure}</p>}

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Button type="submit" size="lg" disabled={status.kind === "submitting"} aria-disabled={status.kind === "submitting"}>
          {status.kind === "submitting" ? "Submitting…" : form.submitLabel}
        </Button>
        <p className="text-caption text-ink-600" aria-live="polite">
          {status.kind === "submitting" ? "Saving your enquiry securely…" : "You will receive a reference number once your enquiry is saved."}
        </p>
      </div>
    </form>
  );
}
