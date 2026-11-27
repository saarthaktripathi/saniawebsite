import type { ReactNode } from "react";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "royal";

const tones: Record<Tone, string> = {
  neutral: "bg-athens text-ink-700 ring-ink-100",
  info: "bg-info-bg text-royal ring-royal-200",
  success: "bg-success-bg text-success ring-success/30",
  warning: "bg-warning-bg/60 text-warning ring-warning/30",
  danger: "bg-danger-bg text-danger ring-danger/30",
  royal: "bg-royal text-white ring-royal",
};

export function Badge({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-bold ring-1 ring-inset ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/** Truthful service/platform status. Colour is never the only signal: the text states it. */
export function StatusBadge({ label, tone = "info" }: { label: string; tone?: Tone }) {
  return (
    <Badge tone={tone}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      <span>
        <span className="sr-only">Status: </span>
        {label}
      </span>
    </Badge>
  );
}
