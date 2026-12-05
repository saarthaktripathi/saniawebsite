"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FieldShell, inputClass } from "./field";

/** Withdraw optional marketing permission (consent withdrawal, V3-080). */
export function PreferencesForm() {
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "submitting" | "done" | "error"; message?: string }>({ kind: "idle" });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (state.kind === "submitting") return;
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/api/v1/privacy/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, action: "withdraw_marketing", website_confirm: hp }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; fields?: Record<string, string> };
      if (res.ok) setState({ kind: "done", message: data.message });
      else setState({ kind: "error", message: data.fields?.email ?? data.message ?? "Your preferences could not be updated. Please try again." });
    } catch {
      setState({ kind: "error", message: "We could not reach the server. Nothing was changed." });
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="max-w-xl rounded-card bg-surface p-6 shadow-card md:p-8" aria-label="Withdraw marketing permission">
      <h2 className="text-h4 font-bold">Stop optional marketing updates</h2>
      <p className="mt-2 text-small text-fg-muted">Enter the email address you used. Messages needed to respond to an open enquiry are not affected.</p>
      <div className="mt-5">
        <FieldShell id="pref-email" label="Email address" required error={state.kind === "error" ? state.message : undefined}>
          <input id="pref-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={state.kind === "error" ? true : undefined} aria-describedby={state.kind === "error" ? "pref-email-err" : undefined} className={inputClass(state.kind === "error")} />
        </FieldShell>
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="pref-hp">Leave empty</label>
        <input id="pref-hp" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
      </div>
      <Button type="submit" className="mt-5" disabled={state.kind === "submitting"}>
        {state.kind === "submitting" ? "Updating…" : "Withdraw marketing permission"}
      </Button>
      <p role="status" aria-live="polite" className="mt-4 text-small font-semibold text-success">
        {state.kind === "done" ? state.message : ""}
      </p>
    </form>
  );
}
