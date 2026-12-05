import Link from "next/link";
import type { Feature } from "@/content/types";
import { Notice } from "@/components/ui/notice";
import { Steps } from "@/components/ui/steps";
import { Tabs } from "@/components/ui/tabs";
import { buttonClass } from "@/components/ui/button";

/** Renders the distinctive per-vertical blocks (tabs, comparison table, notice, pathway, checklist). */
export function FeatureBlock({ feature, accent }: { feature: Feature; accent: string }) {
  switch (feature.type) {
    case "audienceTabs":
      return (
        <div>
          <h3 className="text-h3 font-extrabold">{feature.title}</h3>
          {feature.intro && <p className="mt-3 max-w-3xl text-body text-fg-muted">{feature.intro}</p>}
          <div className="mt-6">
            <Tabs
              label={feature.title}
              tabs={feature.tabs.map((t) => ({
                label: t.label,
                content: (
                  <div className="rounded-card bg-surface p-6 shadow-card md:p-8">
                    <h4 className="text-h4 font-bold">{t.heading}</h4>
                    <ul className="mt-4 grid gap-3 md:grid-cols-2">
                      {t.points.map((p) => (
                        <li key={p} className="flex gap-3 text-small md:text-body">
                          <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full" style={{ backgroundColor: accent }} />
                          {p}
                        </li>
                      ))}
                    </ul>
                    {t.cta && (
                      <Link href={t.cta.href} className={buttonClass("primary", "md", "mt-6")}>
                        {t.cta.label}
                      </Link>
                    )}
                  </div>
                ),
              }))}
            />
          </div>
        </div>
      );
    case "comparison":
      return (
        <div>
          <h3 className="text-h3 font-extrabold">{feature.title}</h3>
          {feature.intro && <p className="mt-3 max-w-3xl text-body text-fg-muted">{feature.intro}</p>}
          <div className="mt-6 overflow-x-auto rounded-card bg-surface shadow-card" tabIndex={0} role="region" aria-label={`${feature.title} (scrollable table)`}>
            <table className="w-full min-w-[640px] border-collapse text-left text-small">
              <caption className="sr-only">{feature.title}</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="p-4 font-bold text-fg-muted">
                    <span className="sr-only">Aspect</span>
                  </th>
                  {feature.columns.map((c) => (
                    <th key={c} scope="col" className="p-4 font-extrabold">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {feature.rows.map((r) => (
                  <tr key={r.label} className="border-b border-line last:border-0">
                    <th scope="row" className="p-4 align-top font-bold">
                      {r.label}
                    </th>
                    {r.values.map((v, i) => (
                      <td key={`${r.label}-${i}`} className="p-4 align-top text-fg-soft">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {feature.note && <p className="mt-3 text-caption text-fg-muted">{feature.note}</p>}
        </div>
      );
    case "notice":
      return (
        <Notice tone={feature.tone} title={feature.title}>
          <p>{feature.body}</p>
          {feature.points && (
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {feature.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </Notice>
      );
    case "pathway":
      return (
        <div>
          <h3 className="text-h3 font-extrabold">{feature.title}</h3>
          {feature.intro && <p className="mb-6 mt-3 max-w-3xl text-body text-fg-muted">{feature.intro}</p>}
          <Steps steps={feature.stages} />
        </div>
      );
    case "checklist":
      return (
        <div>
          <h3 className="text-h3 font-extrabold">{feature.title}</h3>
          {feature.intro && <p className="mt-3 max-w-3xl text-body text-fg-muted">{feature.intro}</p>}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {feature.groups.map((g) => (
              <div key={g.heading} className="rounded-card bg-surface p-6 shadow-card">
                <h4 className="text-h4 font-bold">{g.heading}</h4>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-small text-fg-soft md:text-body">
                  {g.items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      );
  }
}
