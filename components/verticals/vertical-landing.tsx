import Image from "next/image";
import Link from "next/link";
import type { VerticalContent, VerticalSectionKey } from "@/content/types";
import { logos, toneScales, verticalAccents } from "@/config/brand";
import { operationalStatusText, verticals } from "@/config/verticals";
import { platformsMeta, platformStatusLabel } from "@/config/platforms";
import { DEPARTMENTS } from "@/config/departments";
import type { PublicContact, PublicPlatform, PublicSocial } from "@/lib/public-data";
import { PageHero } from "@/components/content/page-hero";
import { CtaBand } from "@/components/content/cta-band";
import { Accordion } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button";
import { Card, LinkCard } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Section } from "@/components/ui/section";
import { CheckList, Steps } from "@/components/ui/steps";
import { GenerativeArt } from "@/components/art/generative-art";
import { FeatureBlock } from "./feature-block";
import { FigureHero } from "./figure-hero";
import { ContactPanel } from "./contact-panel";

/** The vertical's generative artwork on its brand colour. */
function VerticalArtCard({ verticalKey }: { verticalKey: VerticalContent["key"] }) {
  return (
    <div aria-hidden className="aspect-[16/10] w-full overflow-hidden rounded-card p-2 shadow-card" style={{ backgroundColor: verticalAccents[verticalKey].base }}>
      <GenerativeArt vertical={verticalKey} />
    </div>
  );
}

/**
 * The vertical's hero card: its approved logo over a 3D person pointing at its core services,
 * dressed in the vertical's colour. Without WebGL it shows the generative art instead.
 */
export function VerticalLogoCard({ verticalKey, points }: { verticalKey: VerticalContent["key"]; points: string[] }) {
  const accent = verticalAccents[verticalKey];
  const src = (logos.verticals as Record<string, string>)[verticalKey];
  // A royal jacket gets near-black trousers; every other colour pairs with Sapphire navy.
  const trousers = accent.base === toneScales.sapphire[3] ? toneScales.blackRussian[1] : toneScales.sapphire[1];
  const logo = src ? (
    <Image src={src} alt={verticals[verticalKey].name} width={256} height={104} unoptimized className="h-auto w-full max-w-[180px]" />
  ) : (
    // No approved vertical lockup exists for this vertical (docs/content-gaps.md): show the
    // approved parent logo and the vertical name as plain text, never a fabricated lockup.
    <div>
      <Image src={logos.horizontalWhite.src} alt="Sania Job Bowl" width={240} height={55} unoptimized className="h-auto w-full max-w-[170px]" />
      <p className="mt-2 text-h4 font-bold text-white">{verticals[verticalKey].shortName}</p>
    </div>
  );
  return (
    <FigureHero
      logo={logo}
      points={points.slice(0, 4)}
      accent={accent.base}
      colors={{ jacket: accent.base, trousers, glow: accent.tint }}
      fallback={<VerticalArtCard verticalKey={verticalKey} />}
    />
  );
}

function CardsGrid({ items }: { items: { title: string; body: string }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="stagger">
      {items.map((it) => (
        <Card key={it.title} className="h-full">
          <h3 className="text-h4 font-bold">{it.title}</h3>
          <p className="mt-2 text-small text-fg-muted md:text-body">{it.body}</p>
        </Card>
      ))}
    </div>
  );
}

export function VerticalLanding({
  c,
  platform,
  contacts,
  social,
  extraFaqs,
  title,
  lead,
}: {
  c: VerticalContent;
  platform: PublicPlatform | null;
  contacts: PublicContact[];
  social: PublicSocial[];
  extraFaqs: { q: string; a: string }[];
  title: string;
  lead: string;
}) {
  const meta = verticals[c.key];
  const accent = verticalAccents[c.key];
  const base = `/verticals/${c.key}`;
  type Tone = "default" | "white";
  // Backgrounds alternate by position, so each vertical's own section order stays readable.
  const sections: Record<VerticalSectionKey, (tone: Tone) => React.ReactNode> = {
    audiences: (tone) => (
      <Section key="audiences" id="who" tone={tone} eyebrow="Who it is for" title={c.audiences.title} intro={c.audiences.intro}>
        <CardsGrid items={c.audiences.items} />
      </Section>
    ),
    coreServices: (tone) => (
      <Section key="core" id="services" tone={tone} eyebrow="Core services" title={c.coreServices.title} intro={c.coreServices.intro}>
        <CardsGrid items={c.coreServices.items} />
      </Section>
    ),
    features: (tone) =>
      c.features.length ? (
        <Section key="features" id="highlights" tone={tone}>
          <div className="space-y-12">
            {c.features.map((f) => (
              <FeatureBlock key={f.title} feature={f} accent={accent.base} />
            ))}
          </div>
        </Section>
      ) : null,
    serviceModels: (tone) => (
      <Section key="models" id="models" tone={tone} eyebrow="Service models" title={c.serviceModels.title} intro={c.serviceModels.intro}>
        <CardsGrid items={c.serviceModels.items} />
      </Section>
    ),
    howItWorks: (tone) => (
      <Section key="how" id="how-it-works" tone={tone} eyebrow="How it works" title={c.howItWorks.title}>
        <Steps steps={c.howItWorks.steps} />
      </Section>
    ),
    eligibility: (tone) => (
      <Section key="eligibility" id="eligibility" tone={tone} eyebrow="Eligibility" title={c.eligibility.title} intro={c.eligibility.intro}>
        <CheckList items={c.eligibility.items} />
      </Section>
    ),
    operationalProcess: (tone) => (
      <Section key="ops" id="process" tone={tone} eyebrow="Operational process" title={c.operationalProcess.title} intro={c.operationalProcess.intro}>
        <ol className="relative space-y-4 border-l-2 pl-6 md:pl-8" data-reveal="stagger" style={{ borderColor: accent.base }}>
          {c.operationalProcess.steps.map((s, i) => (
            <li key={s.title} className="relative rounded-card bg-surface p-5 shadow-card md:p-6">
              <span aria-hidden className="absolute -left-[33px] top-6 size-4 rounded-full ring-4 ring-white md:-left-[41px]" style={{ backgroundColor: accent.base }} />
              <h3 className="text-h4 font-bold">
                <span className="text-fg-subtle">{String(i + 1).padStart(2, "0")} · </span>
                {s.title}
              </h3>
              <p className="mt-1 text-small text-fg-muted md:text-body">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>
    ),
    sectors: (tone) => (
      <Section key="sectors" id="sectors" tone={tone} eyebrow="Industries and sectors" title={c.sectors.title} intro={c.sectors.intro}>
        <ul className="flex flex-wrap gap-3">
          {c.sectors.items.map((s) => (
            <li key={s} className="rounded-full bg-surface px-4 py-2 text-small font-semibold shadow-card ring-1 ring-line">
              {s}
            </li>
          ))}
        </ul>
      </Section>
    ),
    connected: (tone) => (
      <Section key="connected" id="connected" tone={tone} eyebrow="Connected verticals" title={c.connected.title} intro={c.connected.intro}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="stagger">
          {c.connected.items.map((item) => (
            <LinkCard
              key={item.key}
              href={`/verticals/${item.key}`}
              title={verticals[item.key].name}
              body={item.reason}
              accent={verticalAccents[item.key].base}
              cta={`Explore ${verticals[item.key].shortName}`}
            />
          ))}
        </div>
        <p className="mt-6 text-caption text-fg-muted">
          Related services are qualified separately. Your details are shared with another vertical only with your agreement.
        </p>
      </Section>
    ),
    platform: (tone) => (
      <Section key="platform" id="platform" tone={tone} eyebrow="Digital platform" title={c.platform.title}>
        <Card>
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="max-w-2xl">
              {platform && (
                <div className="mb-3 flex flex-wrap items-center gap-3">
                  <h3 className="text-h4 font-bold">{platform.name}</h3>
                  <StatusBadge label={platformStatusLabel[platform.status]} tone={platform.status === "LIVE" ? "success" : "info"} />
                </div>
              )}
              <p className="text-body text-fg-soft">{c.platform.body}</p>
            </div>
            {platform && (
              <ButtonLink href={platformsMeta[platform.key].route} variant="secondary">
                About {platform.name.replace("Sania ", "")}
              </ButtonLink>
            )}
          </div>
        </Card>
      </Section>
    ),
    coverage: (tone) => (
      <Section key="coverage" id="coverage" tone={tone} eyebrow="Coverage and limitations" title={c.coverage.title} intro={c.coverage.summary}>
        <ul className="grid gap-3 md:grid-cols-2" data-reveal="stagger">
          {c.coverage.limitations.map((l) => (
            <li key={l} className="rounded-control border-l-4 bg-surface p-4 text-small shadow-card md:text-body" style={{ borderColor: accent.base }}>
              {l}
            </li>
          ))}
        </ul>
        <p className="mt-6">
          <Link href="/locations" className="font-bold text-accent underline underline-offset-4">
            Check verified service locations
          </Link>
        </p>
      </Section>
    ),
    partnership: (tone) => (
      <Section key="partnership" id="partner" tone={tone} eyebrow="Partnership opportunities" title={c.partnership.title}>
        <Card className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl text-body text-fg-soft">{c.partnership.body}</p>
          <ButtonLink href={c.partnership.href} variant="primary">
            {c.partnership.label}
          </ButtonLink>
        </Card>
      </Section>
    ),
    topics: (tone) => (
      <Section key="topics" id="explore" tone={tone} eyebrow={`Explore ${meta.shortName}`} title="Detailed guides">
        <nav aria-label={`${meta.shortName} pages`}>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="stagger">
            {c.topics.map((t) => (
              <li key={t.slug}>
                <LinkCard href={`${base}/${t.slug}`} title={t.title} body={t.summary} accent={accent.base} cta="Read guide" />
              </li>
            ))}
          </ul>
        </nav>
      </Section>
    ),
    faqs: (tone) => (
      <Section key="faqs" id="faqs" tone={tone} eyebrow="FAQs" title={`${meta.shortName} — frequently asked questions`}>
        <Accordion items={[...c.faqs, ...extraFaqs]} />
        <p className="mt-6">
          <Link href={`${base}/faq`} className="font-bold text-accent underline underline-offset-4">
            See all {meta.shortName} FAQs
          </Link>
        </p>
      </Section>
    ),
  };

  return (
    <>
      <PageHero
        crumbs={[
          { label: "Verticals", href: "/verticals" },
          { label: meta.name, href: base },
        ]}
        eyebrow={c.hero.eyebrow}
        title={title}
        lead={lead}
        accent={accent.base}
        status={
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge label={meta.statusLabel} />
            <span className="text-caption text-fg-muted">Declared status: {operationalStatusText[meta.operationalStatus]} — subject to verification</span>
          </div>
        }
        actions={
          <>
            <ButtonLink href={c.cta.href} size="lg">
              {c.cta.label}
            </ButtonLink>
            <ButtonLink href="#explore" variant="secondary" size="lg">
              Explore {meta.shortName}
            </ButtonLink>
          </>
        }
        aside={<VerticalLogoCard verticalKey={c.key} points={c.coreServices.items.map((it) => it.title)} />}
      />

      <Section id="overview" tone="default" eyebrow="Overview" title={`About ${meta.name}`}>
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 text-body text-fg-soft lg:col-span-8">
            {c.positioning.map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          <aside className="space-y-4 lg:col-span-4" aria-label="Corporate affiliation">
            <VerticalArtCard verticalKey={c.key} />
            <Card>
              <p className="text-caption font-bold uppercase tracking-[0.08em] text-accent">Part of Sania Job Bowl</p>
              <p className="mt-2 text-small text-fg-soft">
                {meta.name} is one of seven specialized verticals of Sania Job Bowl Pvt. Ltd. — one company, one connected ecosystem.
              </p>
              <Link href="/about" className="mt-4 inline-block text-small font-bold text-accent underline underline-offset-4">
                About the company
              </Link>
            </Card>
          </aside>
        </div>
      </Section>

      {c.sectionOrder.map((k, i) => sections[k](i % 2 === 0 ? "white" : "default"))}

      <ContactPanel
        title={`Contact the ${DEPARTMENTS[meta.department].name} team`}
        contacts={contacts}
        social={social}
        primary={{ label: meta.primaryCta.label, href: meta.primaryCta.href }}
      />

      <CtaBand title={c.cta.title} body={c.cta.body} primary={{ label: c.cta.label, href: c.cta.href }} secondary={{ label: "Contact Sania", href: "/contact" }} />
    </>
  );
}
