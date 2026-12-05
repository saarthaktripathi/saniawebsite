import type { SimplePage, SimplePageSection } from "@/content/types";
import type { Crumb } from "@/components/navigation/breadcrumbs";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { CheckList, Steps } from "@/components/ui/steps";
import { CtaBand } from "./cta-band";
import { PageHero } from "./page-hero";
import type { ContentOverride } from "@/lib/public-data";
import type { ReactNode } from "react";

export function SectionBody({ s }: { s: SimplePageSection }) {
  return (
    <div className="space-y-6">
      {s.body?.map((p) => (
        <p key={p.slice(0, 40)} className="max-w-3xl text-body text-fg-soft">
          {p}
        </p>
      ))}
      {s.points && <CheckList items={s.points} />}
      {s.items && (
        <div className="grid gap-4 md:grid-cols-2">
          {s.items.map((it) => (
            <Card key={it.title} className="h-full">
              <h3 className="text-h4 font-bold">{it.title}</h3>
              <p className="mt-2 text-small text-fg-muted md:text-body">{it.body}</p>
            </Card>
          ))}
        </div>
      )}
      {s.steps && <Steps steps={s.steps} />}
    </div>
  );
}

/** Generic renderer for SimplePage content (corporate, legal, hubs). */
export function SimplePageView({
  page,
  crumbs,
  override = {},
  notice,
  before,
  after,
  hideCta = false,
}: {
  page: SimplePage;
  crumbs: Crumb[];
  override?: ContentOverride;
  notice?: { tone: "info" | "caution"; title?: string; body: string };
  before?: ReactNode;
  after?: ReactNode;
  hideCta?: boolean;
}) {
  return (
    <>
      <PageHero crumbs={crumbs} eyebrow={page.eyebrow} title={override.title || page.title} lead={override.lead || page.lead} />
      {notice && (
        <div className="container-brand pt-10">
          <Notice tone={notice.tone} title={notice.title}>
            {notice.body}
          </Notice>
        </div>
      )}
      {before}
      <div className="container-brand py-12 md:py-16">
        <div className="space-y-14 md:space-y-16">
          {page.sections.map((s) => (
            <section key={s.heading} aria-labelledby={`s-${slug(s.heading)}`}>
              <h2 id={`s-${slug(s.heading)}`} className="mb-6 text-h3 font-extrabold md:text-[2rem]">
                {s.heading}
              </h2>
              <SectionBody s={s} />
            </section>
          ))}
        </div>
      </div>
      {after}
      {page.cta && !hideCta && <CtaBand title={page.cta.title} body={page.cta.body} primary={{ label: page.cta.label, href: page.cta.href }} />}
    </>
  );
}

export function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
