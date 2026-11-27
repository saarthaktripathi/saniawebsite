"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export type ActionResult = { ok: boolean; message: string; fields?: Record<string, string> } | null;
export type FormAction = (prev: ActionResult, formData: FormData) => Promise<ActionResult>;

/** Transient, accessible confirmation/error message (toast). */
export function Toast({ result }: { result: ActionResult }) {
  const [visible, setVisible] = useState(true);
  // Re-show the toast whenever a new result arrives (state-based "previous value" pattern).
  const [seen, setSeen] = useState(result);
  if (seen !== result) {
    setSeen(result);
    setVisible(true);
  }
  useEffect(() => {
    if (!result?.ok) return;
    const t = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(t);
  }, [result]);
  if (!result || !visible) return null;
  return (
    <div
      role={result.ok ? "status" : "alert"}
      className={`mt-3 rounded-control border-l-4 px-4 py-3 text-small font-semibold ${result.ok ? "border-success bg-success-bg text-success" : "border-danger bg-danger-bg text-danger"}`}
    >
      {result.message}
    </div>
  );
}

/**
 * Wraps a server action with pending state and toast feedback. Server actions enforce
 * authorization themselves; this component only handles UX.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  variant = "primary",
  confirmText,
  className = "",
  inline = false,
}: {
  action: FormAction;
  children?: ReactNode;
  submitLabel: string;
  variant?: "primary" | "secondary" | "brand";
  confirmText?: string;
  className?: string;
  inline?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      <div className={inline ? "flex flex-wrap items-end gap-3" : "space-y-4"}>
        {children}
        <Button type="submit" variant={variant} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
      <Toast result={state} />
    </form>
  );
}
