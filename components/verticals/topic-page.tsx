import Link from "next/link";
import type { TopicContent, VerticalContent } from "@/content/types";
import { verticalAccents } from "@/config/brand";
import { verticals } from "@/config/verticals";
import { PageHero } from "@/components/content/page-hero";
import { CtaBand } from "@/components/content/cta-band";
import { Accordion } from "@/components/ui/accordion";
import { Notice } from "@/components/ui/notice";
import { CheckList, Steps } from "@/components/ui/steps";
import { ButtonLink } from "@/components/ui/button";
import { slug } from "@/components/content/simple-page";

/** Nested vertical page: breadcrumbs, local navigation, specifics, eligibility, procedure, related links, unique CTA. */
export function TopicPage({ c, topic, title, lead }: { c: VerticalContent; topic: TopicContent; title: string; lead: string }) {
  const meta = verticals[c.key];
  const base = `/verticals/${c.key}`;
  const accent = verticalAccents[c.key];
  return (
    <>
      <PageHero
        crumbs={[
          { label: "Verticals", href: "/verticals" },
          { label: meta.name, href: base },
          { label: topic.title, href: `${base}/${topic.slug}` },
        ]}
        eyebrow={meta.name}
        title={title}
        lead={lead}
        accent={accent.base}
        actions={
          <ButtonLink href={topic.cta.href} size="lg">
            {topic.cta.label}
          </ButtonLink>
        }
      />
      <div className="container-brand grid gap-10 py-12 md:py-16 lg:grid-cols-12">
        <aside className="lg:col-span-3" aria-label={`${meta.shortName} navigation`}>
          <nav aria-label={`${meta.shortName} pages`} className="rounded-card bg-white p-4 shadow-card lg:sticky lg:top-28">
            <p className="px-3 pb-2 text-caption font-bold uppercase tracking-[0.08em] text-ink-600">{meta.shortName}</p>
            <ul>
              <li>
                <Link href={base} className="block rounded-control px-3 py-2.5 text-small font-semibold hover:bg-athens">
                  Overview
                </Link>
              </li>
              {c.topics.map((t) => {
                const current = t.slug === topic.slug;
                return (
                  <li key={t.slug}>
                    <Link
                      href={`${base}/${t.slug}`}
                      aria-current={current ? "page" : undefined}
                      className={`block rounded-control border-l-4 px-3 py-2.5 text-small font-semibold hover:bg-athens ${current ? "bg-athens text-ink" : "border-transparent"}`}
                      style={current ? { borderColor: accent.deep } : undefined}
                    >
                      {t.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <article className="space-y-12 lg:col-span-9">
          <div className="space-y-4 text-body text-ink-700">
            {topic.intro.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>

          {topic.sections.map((s) => (
            <section key={s.heading} aria-labelledby={`t-${slug(s.heading)}`}>
              <h2 id={`t-${slug(s.heading)}`} className="mb-4 text-h3 font-extrabold">
                {s.heading}
              </h2>
              {s.body && <p className="mb-4 text-body text-ink-700">{s.body}</p>}
              {s.points && <CheckList items={s.points} />}
              {s.steps && <Steps steps={s.steps} />}
            </section>
          ))}

          {topic.eligibility && (
            <section aria-labelledby="t-eligibility">
              <h2 id="t-eligibility" className="mb-4 text-h3 font-extrabold">
                {topic.eligibility.heading ?? "Eligibility and requirements"}
              </h2>
              <CheckList items={topic.eligibility.items} />
            </section>
          )}

          {topic.procedure && (
            <section aria-labelledby="t-procedure">
              <h2 id="t-procedure" className="mb-4 text-h3 font-extrabold">
                {topic.procedure.heading ?? "Procedure"}
              </h2>
              <Steps steps={topic.procedure.steps} />
            </section>
          )}

          {topic.faqGroups?.map((g) => (
            <section key={g.heading} aria-labelledby={`t-${slug(g.heading)}`}>
              <h2 id={`t-${slug(g.heading)}`} className="mb-4 text-h3 font-extrabold">
                {g.heading}
              </h2>
              <Accordion items={g.faqs} />
            </section>
          ))}

          {topic.disclosure && (
            <Notice tone="caution" title="Important">
              {topic.disclosure}
            </Notice>
          )}

          <section aria-labelledby="t-related">
            <h2 id="t-related" className="mb-4 text-h3 font-extrabold">
              Related pages
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {topic.related.map((r) => (
                <li key={r.href}>
                  <Link href={r.href} className="flex min-h-12 items-center justify-between gap-3 rounded-control bg-white px-5 py-4 font-bold shadow-card hover:text-royal">
                    {r.label}
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </div>
      <CtaBand title={`Next step with ${meta.shortName}`} body={topic.cta.body} primary={{ label: topic.cta.label, href: topic.cta.href }} secondary={{ label: `Back to ${meta.shortName}`, href: base }} />
    </>
  );
}
