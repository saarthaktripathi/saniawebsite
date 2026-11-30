import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/navigation/breadcrumbs";

/** Standard page header: breadcrumbs, eyebrow, H1, lead, status and actions. */
export function PageHero({
  crumbs,
  eyebrow,
  title,
  lead,
  status,
  actions,
  tone = "white",
  accent,
  aside,
}: {
  crumbs: Crumb[];
  eyebrow?: string;
  title: string;
  lead?: string;
  status?: ReactNode;
  actions?: ReactNode;
  tone?: "white" | "royal";
  accent?: string;
  aside?: ReactNode;
}) {
  const dark = tone === "royal";
  return (
    <div className={dark ? "bg-royal text-white" : "bg-white"}>
      {accent && <div aria-hidden className="h-2" style={{ backgroundColor: accent }} />}
      <div className="container-brand py-10 md:py-16">
        <Breadcrumbs items={crumbs} tone={dark ? "dark" : "light"} />
        <div className={`mt-8 grid gap-10 ${aside ? "lg:grid-cols-12 lg:items-center" : ""}`}>
          <div className={aside ? "lg:col-span-7" : "max-w-4xl"}>
            {eyebrow && <p className={`mb-4 text-caption font-bold uppercase tracking-[0.08em] ${dark ? "text-royal-200" : "text-royal"}`}>{eyebrow}</p>}
            <h1 className={`text-h1 ${dark ? "text-white" : ""}`}>{title}</h1>
            {lead && <p className={`mt-6 text-body md:text-lead ${dark ? "text-white/90" : "text-ink-600"}`}>{lead}</p>}
            {status && <div className="mt-6">{status}</div>}
            {actions && <div className="mt-8 flex flex-wrap gap-3 max-sm:*:w-full">{actions}</div>}
          </div>
          {aside && <div className="lg:col-span-5">{aside}</div>}
        </div>
      </div>
    </div>
  );
}
