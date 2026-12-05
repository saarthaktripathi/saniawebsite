import Link from "next/link";
import { notFound } from "next/navigation";
import { platforms } from "@/content/platforms";
import type { PlatformKey } from "@/content/types";
import { PLATFORM_ORDER, platformsMeta, platformStatusLabel } from "@/config/platforms";
import { verticalAccents } from "@/config/brand";
import { verticals } from "@/config/verticals";
import { PageHero } from "@/components/content/page-hero";
import { ModelHero } from "@/components/models/model-hero";
import { MODEL_ACCENTS } from "@/components/models/accents";
import { CtaBand } from "@/components/content/cta-band";
import { Accordion } from "@/components/ui/accordion";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card, LinkCard } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { Section } from "@/components/ui/section";
import { CheckList } from "@/components/ui/steps";
import { getContentOverride, getPlatform, getPublishedFaqs } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return PLATFORM_ORDER.map((platform) => ({ platform }));
}

type Props = { params: Promise<{ platform: string }> };

function isPlatformKey(v: string): v is PlatformKey {
  return Object.hasOwn(platforms, v);
}

export async function generateMetadata({ params }: Props) {
  const { platform } = await params;
  if (!isPlatformKey(platform)) return {};
  return pageMetadata(`/platforms/${platform}`, { title: platformsMeta[platform].name, description: platforms[platform].metaDescription });
}

export default async function PlatformPage({ params }: Props) {
  const { platform } = await params;
  if (!isPlatformKey(platform)) notFound();
  const c = platforms[platform];
  const meta = platformsMeta[platform];
  const path = `/platforms/${platform}`;
  const [live, override, extraFaqs] = await Promise.all([getPlatform(platform), getContentOverride(path), getPublishedFaqs(`platform:${platform}`)]);
  const label = platformStatusLabel[live.status];

  return (
    <>
      <PageHero
        crumbs={[
          { label: "Digital Ecosystem", href: "/platforms" },
          { label: meta.name, href: path },
        ]}
        eyebrow={c.hero.eyebrow}
        title={override.title || c.hero.title}
        lead={override.lead || c.hero.lead}
        status={<StatusBadge label={label} tone={live.status === "LIVE" ? "success" : "info"} />}
        actions={
          // A sign-in/launch action exists ONLY for a released platform with a verified URL (V3-044, QA-005).
          live.launchUrl ? (
            <a href={live.launchUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg")}>
              Open {meta.name}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <Link href={c.fallback.href} className={buttonClass("primary", "lg")}>
              {c.fallback.label}
            </Link>
          )
        }
        aside={<ModelHero variant={platform} accent={MODEL_ACCENTS[platform]} />}
      />

      {!live.launchUrl && (
        <div className="container-brand pt-10">
          <Notice title={`${meta.name} is ${label.toLowerCase()}`}>
            There is no sign-in, registration or app download for this platform yet. {live.releaseNote ?? ""} {c.fallback.body}
          </Notice>
        </div>
      )}

      <Section id="purpose" tone="default" eyebrow="Purpose" title={`What ${meta.name.replace("Sania ", "")} is for`}>
        <div className="max-w-3xl space-y-4 text-body text-fg-soft">
          {c.purpose.map((x) => (
            <p key={x.slice(0, 40)}>{x}</p>
          ))}
        </div>
      </Section>

      <Section id="capabilities" tone="white" eyebrow="Planned capabilities" title="What it is intended to do" intro="These capabilities are planned and may change before release. None of them is available yet unless the status above says Live.">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {c.plannedCapabilities.map((i) => (
            <Card key={i.title} className="h-full bg-surface-2 shadow-none">
              <h3 className="text-h4 font-bold">{i.title}</h3>
              <p className="mt-2 text-small text-fg-soft md:text-body">{i.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section id="audience" tone="default" eyebrow="Eligible audience" title="Who it is for">
        <CheckList items={c.eligibleAudience} />
        <p className="mt-6 text-small text-fg-soft">{c.privacyNote}</p>
      </Section>

      <Section id="verticals" tone="white" eyebrow="Connected verticals" title="Associated Sania verticals">
        <ul className="grid gap-4 md:grid-cols-3">
          {meta.verticals.map((v) => (
            <li key={v}>
              <LinkCard href={`/verticals/${v}`} title={verticals[v].name} body={verticals[v].coreOffer} accent={verticalAccents[v].base} cta="Explore" />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="faqs" tone="default" eyebrow="FAQs" title="Frequently asked questions">
        <Accordion items={[...c.faqs, ...extraFaqs]} />
      </Section>

      <CtaBand title={c.fallback.title} body={c.fallback.body} primary={{ label: c.fallback.label, href: c.fallback.href }} secondary={{ label: "All platforms", href: "/platforms" }} />
    </>
  );
}
