"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import type { FieldDef, FormDef } from "@/config/forms";
import { verticalAccents } from "@/config/brand";
import { enquirySchema, fieldErrors } from "@/lib/validation/enquiry";
import { Button } from "@/components/ui/button";
import { FieldShell, inputClass } from "./field";

type Status = { kind: "idle" } | { kind: "submitting" } | { kind: "saved" } | { kind: "error"; message: string } | { kind: "unavailable"; message: string };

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
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const accent = form.vertical ? verticalAccents[form.vertical] : verticalAccents["talent-solutions"];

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
  const touch = (name: string) => setTouched((t) => (t.has(name) ? t : new Set(t).add(name)));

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
    if (status.kind === "submitting" || status.kind === "saved") return; // double-submit guard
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
        setStatus({ kind: "saved" });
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

  // Live checks drive the ticks and the progress rail only; errors still appear on submit.
  const live = useMemo(() => {
    const r = schema.safeParse(payload());
    return r.success ? {} : fieldErrors(r.error);
    // payload() reads only these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, values, notice, marketing, utm]);
  const passes = (key: string, path: string) => Boolean((values[key] ?? "").trim()) && !live[path];
  const ok = (key: string, path = key) => touched.has(key) && passes(key, path);

  const detailKeys = ["fullName", "email", "phone", ...(form.organization === "required" ? ["organization"] : []), "city"];
  const enquiryKeys = form.fields.filter((f) => f.required).map((f) => f.name);
  const parts = [
    { label: "Your details", done: detailKeys.filter((k) => passes(k, k)).length, total: detailKeys.length },
    { label: "Your enquiry", done: enquiryKeys.filter((n) => passes(`d.${n}`, `details.${n}`)).length, total: enquiryKeys.length },
    { label: "Confirm", done: notice ? 1 : 0, total: 1 },
  ];
  const doneAll = parts.reduce((a, p) => a + p.done, 0);
  const totalAll = parts.reduce((a, p) => a + p.total, 0);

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
      onBlur: () => touch(name),
    } as const;
    const length = (values[name] ?? "").length;
    return (
      <FieldShell
        key={f.name}
        id={id}
        label={f.label}
        required={f.required}
        help={f.help}
        error={e}
        wide={f.type === "textarea"}
        valid={f.type !== "select" && ok(name, `details.${f.name}`)}
        aside={
          f.type === "textarea" && f.maxLength ? (
            <span aria-hidden className={`text-caption tabular-nums transition-colors ${length > f.maxLength * 0.9 ? "font-bold text-danger" : "text-fg-subtle"}`}>
              {length}/{f.maxLength}
            </span>
          ) : undefined
        }
      >
        {f.type === "select" ? (
          <select {...common} onChange={(ev) => (set(name, ev.target.value), touch(name))} className={inputClass(!!e)}>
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
    <form
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="enquiry-form-title"
      className="rounded-card bg-surface p-5 shadow-card sm:p-6 md:p-10"
      style={{ "--form-accent": accent.base, "--form-ring": `color-mix(in srgb, ${accent.base} 26%, transparent)` } as React.CSSProperties}
    >
      <h2 id="enquiry-form-title" className="text-h3 font-extrabold">
        {form.title}
      </h2>
      <p className="mt-2 text-small text-fg-muted">
        Fields marked <span aria-hidden>*</span>
        <span className="sr-only">with an asterisk</span> are required.
      </p>

      {/* Progress rail: one segment per part, filling as required fields pass their checks. */}
      <div className="sticky top-16 z-10 -mx-5 mt-6 bg-surface/95 px-5 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:top-[72px] md:-mx-10 md:px-10">
        <div className="flex items-center justify-between text-caption font-bold text-fg-muted">
          <span>
            {doneAll === totalAll ? "Ready to send" : `${doneAll} of ${totalAll} required answers`}
          </span>
          <span className="tabular-nums" aria-hidden>
            {Math.round((doneAll / totalAll) * 100)}%
          </span>
        </div>
        <ol className="mt-2 grid grid-cols-3 gap-2" aria-label="Form progress">
          {parts.map((p) => {
            const frac = p.total ? p.done / p.total : 1;
            return (
              <li key={p.label}>
                <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <span
                    className="block h-full origin-left rounded-full transition-transform duration-500 ease-out"
                    style={{ transform: `scaleX(${frac})`, backgroundColor: frac === 1 ? "var(--color-success)" : accent.base }}
                  />
                </span>
                <span className={`mt-1.5 block text-caption transition-colors ${frac === 1 ? "font-bold text-success" : "text-fg-muted"}`}>
                  {p.label}
                  <span className="sr-only">: {frac === 1 ? "complete" : `${p.done} of ${p.total} done`}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div ref={summaryRef} tabIndex={-1} aria-live="assertive" className="focus:outline-none">
        {status.kind === "error" && (
          <div role="alert" className="slide-down mt-6 rounded-control border-l-4 border-danger bg-danger-bg p-4">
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
          <div role="alert" className="slide-down mt-6 rounded-control border-l-4 border-danger bg-danger-bg p-4">
            <p className="font-bold text-danger">Not submitted</p>
            <p className="mt-1 text-small">{status.message}</p>
          </div>
        )}
      </div>

      <Part n={1} title="Your details" complete={parts[0]!.done === parts[0]!.total}>
        <div className="mt-2 grid gap-5 md:grid-cols-2">
          <FieldShell id="f-fullName" label="Full name" required error={err("fullName")} valid={ok("fullName")}>
            <input id="f-fullName" name="fullName" autoComplete="name" required aria-invalid={err("fullName") ? true : undefined} aria-describedby={err("fullName") ? "f-fullName-err" : undefined} value={values.fullName ?? ""} onChange={(e) => set("fullName", e.target.value)} onBlur={() => touch("fullName")} className={inputClass(!!err("fullName"))} />
          </FieldShell>
          <FieldShell id="f-email" label={form.emailLabel} required error={err("email")} valid={ok("email")}>
            <input id="f-email" name="email" type="email" autoComplete="email" required aria-invalid={err("email") ? true : undefined} aria-describedby={err("email") ? "f-email-err" : undefined} value={values.email ?? ""} onChange={(e) => set("email", e.target.value)} onBlur={() => touch("email")} className={inputClass(!!err("email"))} />
          </FieldShell>
          <FieldShell id="f-phone" label="Phone number" required error={err("phone")} valid={ok("phone")} help="Indian mobile numbers can be entered without +91.">
            <input id="f-phone" name="phone" type="tel" autoComplete="tel" required aria-invalid={err("phone") ? true : undefined} aria-describedby={["f-phone-help", err("phone") ? "f-phone-err" : ""].filter(Boolean).join(" ")} value={values.phone ?? ""} onChange={(e) => set("phone", e.target.value)} onBlur={() => touch("phone")} className={inputClass(!!err("phone"))} />
          </FieldShell>
          {form.organization !== "hidden" && (
            <FieldShell id="f-organization" label={form.organizationLabel ?? "Organization"} required={form.organization === "required"} error={err("organization")} valid={ok("organization")}>
              <input id="f-organization" name="organization" autoComplete="organization" required={form.organization === "required"} aria-invalid={err("organization") ? true : undefined} aria-describedby={err("organization") ? "f-organization-err" : undefined} value={values.organization ?? ""} onChange={(e) => set("organization", e.target.value)} onBlur={() => touch("organization")} className={inputClass(!!err("organization"))} />
            </FieldShell>
          )}
          <FieldShell id="f-city" label="Your city" required error={err("city")} valid={ok("city")}>
            <input id="f-city" name="city" autoComplete="address-level2" required aria-invalid={err("city") ? true : undefined} aria-describedby={err("city") ? "f-city-err" : undefined} value={values.city ?? ""} onChange={(e) => set("city", e.target.value)} onBlur={() => touch("city")} className={inputClass(!!err("city"))} />
          </FieldShell>
        </div>
      </Part>

      <Part n={2} title="About your enquiry" complete={parts[1]!.done === parts[1]!.total}>
        <div className="mt-2 grid gap-5 md:grid-cols-2">{form.fields.map(renderField)}</div>
      </Part>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="f-website-confirm">Leave this field empty</label>
        <input id="f-website-confirm" name="website_confirm" tabIndex={-1} autoComplete="off" value={values.website_confirm ?? ""} onChange={(e) => set("website_confirm", e.target.value)} />
      </div>

      <Part n={3} title="Confirm and send" complete={notice} className="bg-surface-2/60">
        <div className="mt-2 space-y-4">
          <div className="flex gap-3">
            <Checkbox
              id="f-notice"
              checked={notice}
              onChange={setNotice}
              required
              invalid={!!err("noticeAcknowledged")}
              describedBy={err("noticeAcknowledged") ? "f-notice-err" : undefined}
            />
            <div>
              <label htmlFor="f-notice" className="text-small">
                I have read the{" "}
                <Link href={notice_.href} target="_blank" className="font-bold text-accent underline">
                  {notice_.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </Link>{" "}
                and agree that Sania Job Bowl may use these details to respond to this enquiry. <span aria-hidden>*</span>
              </label>
              {err("noticeAcknowledged") && (
                <p id="f-notice-err" className="field-error mt-1 text-small font-semibold text-danger">
                  {err("noticeAcknowledged")}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <Checkbox id="f-marketing" checked={marketing} onChange={setMarketing} />
            <label htmlFor="f-marketing" className="text-small">
              Optional: I would like to receive occasional updates about Sania services by email. You can withdraw this at any time on the{" "}
              <Link href="/privacy/choices" className="font-bold text-accent underline">
                communication preferences
              </Link>{" "}
              page.
            </label>
          </div>
        </div>
      </Part>

      {form.disclosure && <p className="mt-6 rounded-control border-l-4 border-flamingo-700 bg-danger-bg p-4 text-small">{form.disclosure}</p>}

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Button
          type="submit"
          size="lg"
          disabled={status.kind === "submitting" || status.kind === "saved"}
          aria-disabled={status.kind === "submitting" || status.kind === "saved"}
          className={`group relative overflow-hidden transition-[background-color,transform] duration-150 enabled:hover:-translate-y-px enabled:active:translate-y-px enabled:active:scale-[0.985] ${status.kind === "saved" ? "!bg-success" : ""}`}
        >
          {status.kind === "submitting" ? (
            <>
              <LoaderCircle aria-hidden className="size-5 animate-spin" /> Submitting…
            </>
          ) : status.kind === "saved" ? (
            <>
              <Check aria-hidden className="size-5" /> Saved
            </>
          ) : (
            <>
              {form.submitLabel}
              <ArrowRight aria-hidden className="size-5 transition-transform duration-150 group-hover:translate-x-[3px]" />
            </>
          )}
        </Button>
        <p className="text-caption text-fg-muted" aria-live="polite">
          {status.kind === "submitting"
            ? "Saving your enquiry securely…"
            : status.kind === "saved"
              ? "Saved. Opening your reference number…"
              : "You will receive a reference number once your enquiry is saved."}
        </p>
      </div>
    </form>
  );
}

/** Native checkbox (keyboard, labels and tests unchanged) drawn as a brand box with a ticking mark. */
function Checkbox({
  id,
  checked,
  onChange,
  required,
  invalid,
  describedBy,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  required?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <span className="relative mt-0.5 grid size-6 shrink-0 place-items-center">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        required={required}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        className={`peer size-6 cursor-pointer appearance-none rounded-[6px] border-2 bg-surface transition-[background-color,border-color,transform] duration-150 checked:border-royal checked:bg-royal hover:border-royal active:scale-90 ${invalid ? "border-danger field-shake" : "border-line-input"}`}
      />
      <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute size-4 text-white opacity-0 peer-checked:opacity-100 peer-checked:[&_path]:animate-[tick-draw_260ms_var(--ease)_both]" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="24" />
      </svg>
    </span>
  );
}

/** A section card: its number turns into a drawn tick once every required field in it passes. */
function Part({ n, title, complete, children, className = "" }: { n: number; title: string; complete: boolean; children: ReactNode; className?: string }) {
  return (
    <fieldset className={`mt-6 rounded-card border-2 border-line p-5 transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--form-accent)] focus-within:shadow-[0_0_0_4px_var(--form-ring)] md:p-6 ${className}`}>
      <legend className="flex items-center gap-3 px-2 text-h4 font-bold">
        <span
          aria-hidden
          className={`grid size-8 place-items-center rounded-full text-small font-extrabold transition-colors duration-300 ${complete ? "bg-success text-white" : "bg-surface-2 text-fg-soft"}`}
        >
          {complete ? (
            <svg viewBox="0 0 24 24" className="tick-draw size-4" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          ) : (
            n
          )}
        </span>
        {title}
        {complete && <span className="sr-only"> (complete)</span>}
      </legend>
      {children}
    </fieldset>
  );
}
