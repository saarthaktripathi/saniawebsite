import type { ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";

export function Notice({
  tone = "info",
  title,
  children,
  className = "",
}: {
  tone?: "info" | "caution";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === "caution" ? AlertTriangle : Info;
  return (
    <div
      role="note"
      className={`flex gap-4 rounded-card border-l-4 p-5 md:p-6 ${
        tone === "caution" ? "border-flamingo-700 bg-danger-bg" : "border-royal bg-surface"
      } ${className}`}
    >
      <Icon aria-hidden className={`mt-0.5 size-6 shrink-0 ${tone === "caution" ? "text-flamingo-700" : "text-accent"}`} />
      <div className="min-w-0">
        {title && <p className="mb-1 font-bold text-fg">{title}</p>}
        <div className="text-small text-fg-soft md:text-body">{children}</div>
      </div>
    </div>
  );
}
