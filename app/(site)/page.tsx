import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { messaging, verticalAccents } from "@/config/brand";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "@/config/partnerships";
import { platformsMeta, platformStatusLabel } from "@/config/platforms";
import { verticalContent } from "@/content/verticals";
import { ButtonLink } from "@/components/ui/button";
import { LinkCard, Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Section } from "@/components/ui/section";
import { StakeholderSelector } from "@/components/homepage/stakeholder-selector";
import { EcosystemJourney } from "@/components/homepage/ecosystem-journey";
import { JourneyChapter } from "@/components/homepage/journey-chapter";
import { StepsTimeline } from "@/components/homepage/steps-timeline";
import { EnterHeading } from "@/components/motion/enter-heading";
import { JsonLd } from "@/components/seo/json-ld";
import { getContentOverride, getPlatforms, getPublishedPosts, getVerifiedCities } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, LEGAL_NAME } from "@/lib/site";

export const revalidate = 300;

export async function generateMetadata() {
  return pageMetadata("/", {
    title: "Sania Job Bowl — Empowering Jobs. Enabling Growth.",
    description: `${messaging.overview} ${messaging.ecosystem}`,
  });
}

const HOW_IT_WORKS = [
  { title: "Tell us what you need", body: "Choose your path or send an enquiry. Every submission is saved securely with a reference number." },
  { title: "Reach the right team", body: "Your enquiry is routed to the responsible vertical team — recruitment, staffing, payroll, partnerships or support." },
  { title: "Consultation and qualification", body: "A team member reviews your requirement, confirms availability in your location and agrees the scope with you." },
  { title: "Connected delivery", body: "Services are delivered by the vertical you engage. Related services are offered only with your agreement." },
];

export default async function HomePage() {
  const [override, platforms, cities, posts] = await Promise.all([getContentOverride("/"), getPlatforms(), getVerifiedCities(), getPublishedPosts(3)]);
  const sectors = Array.from(new Set([...verticalContent["talent-solutions"].sectors.items, ...verticalContent["one-day-hiring"].sectors.items])).slice(0, 10);

  return (
    <>
      {/* 2–3, 5, 6, 9. Hero and the ecosystem journey: one sticky 3D stage that morphs as the
          verticals, platforms and connected-ecosystem chapters scroll past it. */}
      <EcosystemJourney
        nodes={VERTICAL_ORDER.map((k) => ({ key: k, name: verticals[k].name, color: verticalAccents[k].base }))}
        platformCount={platforms.length}
        hero={
          <section aria-labelledby="hero-heading" className="hero-enter py-8 md:py-14 lg:py-16">
            <p className="mb-5 text-caption font-bold uppercase tracking-[0.08em] text-accent">Integrated Workforce &amp; Employment Solutions</p>
            <EnterHeading id="hero-heading" text={override.title || messaging.positioning} accentFrom="." className="text-[clamp(2.6rem,1.7rem+3.2vw,4.25rem)] font-extrabold leading-[1] tracking-[-0.035em]" />
            <p className="mt-6 max-w-2xl text-body text-fg-muted md:text-lead">{override.lead || messaging.overview}</p>
            <p className="mt-4 text-small font-bold text-fg-soft">{messaging.pillars}</p>
            <div className="mt-8 flex flex-wrap gap-3 max-sm:*:w-full">
              <ButtonLink href="/verticals" size="lg">
                Explore Our Services
              </ButtonLink>
              <ButtonLink href="/enquiry/talent-solutions" variant="secondary" size="lg">
                Submit a Hiring Requirement
              </ButtonLink>
            </div>
            <a href="#verticals" className="mt-10 hidden items-center gap-2 text-small font-bold text-fg-muted transition-colors hover:text-fg lg:inline-flex">
              <ArrowDown aria-hidden className="size-4" /> Scroll through the ecosystem
            </a>
          </section>
        }
      >
        <JourneyChapter id="verticals" stage={1} accent={VERTICAL_ORDER.map((k) => verticalAccents[k].base)} eyebrow={messaging.ecosystem} title="Seven specialized verticals" intro="Each vertical focuses on one part of the employment journey. Together they work as one connected ecosystem.">
          <ul className="divide-y divide-line border-y border-line" data-reveal="stagger">
            {VERTICAL_ORDER.map((k, i) => (
              <li key={k} data-node={`v:${i}`}>
                <Link
                  href={`/verticals/${k}`}
                  className="group -mx-3 flex items-center gap-4 rounded-control px-3 py-4 transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--row-tint)_16%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--row-tint)_16%,transparent)]"
                  style={{ "--row-tint": verticalAccents[k].tint } as React.CSSProperties}
                >
                  <span aria-hidden className="size-4 shrink-0 rounded-full transition-transform duration-150 group-hover:scale-125" style={{ backgroundColor: verticalAccents[k].base }} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body font-bold">{verticals[k].name}</span>
                    <span className="block text-small text-fg-muted">{verticals[k].coreOffer}</span>
                    <span className="mt-1 block text-caption text-fg-subtle">{verticals[k].statusLabel}</span>
                  </span>
                  <ArrowRight aria-hidden className="size-5 shrink-0 text-fg-faint transition duration-150 group-hover:translate-x-[3px] group-hover:text-fg" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-col gap-4 rounded-card bg-royal p-6 text-white sm:flex-row sm:items-center sm:justify-between" data-reveal>
            <div>
              <p className="text-h4 font-extrabold text-white">Not sure where to start?</p>
              <p className="mt-1 text-small text-white/90">Answer two quick questions and we will point you to the right team.</p>
            </div>
            <ButtonLink href="/find-your-sania-solution" variant="inverse" className="shrink-0">
              Find your solution
            </ButtonLink>
          </div>
        </JourneyChapter>

        <JourneyChapter id="platforms" stage={2} accent={["#868FDA", "#3A4AC0", "#ADB4E6"]} eyebrow="Digital ecosystem" title="Four platforms in development" intro="Platform status is shown as it truly is. Sign-in links appear only once a platform is released and verified.">
          <ul className="grid gap-3 sm:grid-cols-2" data-reveal="stagger">
            {platforms.map((p, j) => (
              <li key={p.key} data-node={`p:${j}`}>
                <LinkCard href={platformsMeta[p.key].route} title={p.name} body={p.description} meta={<StatusBadge label={platformStatusLabel[p.status]} />} cta="Platform details" />
              </li>
            ))}
          </ul>
        </JourneyChapter>

        <JourneyChapter id="ecosystem" stage={3} accent={["#19B194", "#ADB4E6", "#4CE6C8"]} eyebrow="How it connects" title="One company. One connected ecosystem." intro={messaging.workThatWorksLead}>
          <ol className="space-y-3" aria-label="Sania ecosystem structure" data-reveal="stagger">
            <li className="rounded-card bg-royal px-6 py-5 text-white">
              <p className="text-caption font-bold uppercase tracking-[0.08em] text-royal-200">Parent company</p>
              <p className="text-h4 font-extrabold text-white">Sania Job Bowl Pvt. Ltd.</p>
            </li>
            <li className="rounded-card bg-surface-2 px-6 py-5">
              <p className="text-small font-bold">Seven specialized business verticals</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {VERTICAL_ORDER.map((k) => (
                  <li key={k}>
                    <Link href={`/verticals/${k}`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-3.5 text-caption font-bold ring-1 ring-line transition-colors hover:bg-tint">
                      <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: verticalAccents[k].base }} />
                      {verticals[k].shortName}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
            <li className="rounded-card bg-surface-2 px-6 py-5">
              <p className="text-small font-bold">Four digital platforms</p>
              <p className="mt-1 text-small text-fg-muted">{platforms.map((p) => `${p.name.replace("Sania ", "")} (${platformStatusLabel[p.status]})`).join(" · ")}</p>
            </li>
            <li className="rounded-card border-2 border-dashed border-line-strong px-6 py-5">
              <p className="text-small font-bold">Secure internal operations</p>
              <p className="text-caption text-fg-muted">One enquiry system, department routing, consent records and access controls shared by every vertical.</p>
            </li>
          </ol>
        </JourneyChapter>
      </EcosystemJourney>

      {/* 4. Stakeholder discovery selector */}
      <Section id="audiences" tone="default" accent={["#19B194", "#868FDA"]} eyebrow="Find your path" title="I am a…" intro="Choose who you are to see the services, programs and next steps most relevant to you.">
        <StakeholderSelector
          platforms={platforms.map((p) => ({
            key: p.key,
            name: p.name,
            statusLabel: platformStatusLabel[p.status],
            route: platformsMeta[p.key].route,
            launchUrl: p.launchUrl,
          }))}
        />
      </Section>

      {/* 7. How Sania works */}
      <Section id="how" tone="royal" accent={["#ADB4E6", "#B7D437"]} eyebrow="How Sania works" title="From first enquiry to connected delivery">
        <StepsTimeline steps={HOW_IT_WORKS} />
      </Section>

      {/* 8. Industries and workforce solutions */}
      <Section id="industries" tone="white" accent={["#B7D437", "#1EAE59"]} eyebrow="Industries and workforce solutions" title="Workforce support across sectors" intro="Sector coverage is confirmed for each requirement during consultation.">
        <div className="grid gap-8 lg:grid-cols-12">
          <ul className="flex flex-wrap content-start gap-3 lg:col-span-7">
            {sectors.map((s) => (
              <li key={s} className="rounded-full bg-surface-2 px-4 py-2 text-small font-semibold">
                {s}
              </li>
            ))}
          </ul>
          <div className="grid gap-3 lg:col-span-5">
            {[
              { k: "talent-solutions" as const, t: "Permanent and volume hiring" },
              { k: "one-day-hiring" as const, t: "Flexible, event and recurring staffing" },
              { k: "payroll-solutions" as const, t: "Payroll and workforce administration" },
            ].map(({ k, t }) => (
              <Link key={k} href={`/verticals/${k}`} className="flex items-center justify-between rounded-control bg-surface-2 p-4 font-bold hover:bg-tint">
                {t}
                <span aria-hidden>→</span>
              </Link>
            ))}
          </div>
        </div>
      </Section>

      {/* 10. Partnership opportunities */}
      <Section id="partnerships" tone="default" accent={["#ED5735", "#5358A6"]} eyebrow="Partnership opportunities" title="Grow with Sania" intro="Seven partnership routes, each with clear qualification, due diligence and a written agreement. Applying is never the same as approval.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PARTNERSHIP_ORDER.map((k) => (
            <li key={k}>
              <Link href={`/partnerships/${k}`} className="flex h-full flex-col rounded-control bg-surface-2 p-5 hover:bg-tint">
                <span className="font-bold">{partnershipsMeta[k].name}</span>
                <span className="mt-1 text-caption text-fg-muted">{partnershipsMeta[k].summary}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/partnerships" className="flex h-full items-center justify-center rounded-control bg-royal p-5 font-bold text-white transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-royal-700 hover:shadow-lift">
              Explore partnerships →
            </Link>
          </li>
        </ul>
      </Section>

      {/* 11. Verified service coverage */}
      <Section id="coverage" tone="white" accent={["#19B194", "#4CE6C8"]} eyebrow="Service coverage" title="Verified locations only">
        <Card className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            {cities.length > 0 ? (
              <p className="text-body text-fg-soft">
                Sania services are currently verified in <strong>{cities.length}</strong> {cities.length === 1 ? "city" : "cities"}:{" "}
                {cities.map((c) => c.city).join(", ")}. Availability differs by vertical.
              </p>
            ) : (
              <p className="text-body text-fg-soft">
                Service coverage is being verified city by city. Sania lists a location only after its services, offices or partner hubs have been confirmed — tell us where you need
                support and the team will confirm availability.
              </p>
            )}
          </div>
          <ButtonLink href="/locations" variant="secondary">
            Find by city
          </ButtonLink>
        </Card>
      </Section>

      {/* 12. Corporate trust and information */}
      <Section id="trust" tone="default" accent={["#868FDA", "#ADB4E6"]} eyebrow="About Sania Job Bowl" title={messaging.tagline}>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="bg-surface-2 shadow-none">
            <h3 className="text-h4 font-bold">Our mission</h3>
            <p className="mt-2 text-small text-fg-soft md:text-body">{messaging.mission}</p>
          </Card>
          <Card className="bg-surface-2 shadow-none">
            <h3 className="text-h4 font-bold">Our vision</h3>
            <p className="mt-2 text-small text-fg-soft md:text-body">{messaging.vision}</p>
          </Card>
          <Card className="bg-surface-2 shadow-none">
            <h3 className="text-h4 font-bold">Our commitments</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-small text-fg-soft">
              <li>No job or partnership is ever “guaranteed” for a fee.</li>
              <li>We publish only verified contacts, offices and claims.</li>
              <li>Your enquiry data is used only to respond to you.</li>
            </ul>
          </Card>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-small font-bold">
          <Link href="/about" className="text-accent underline underline-offset-4">
            About Sania
          </Link>
          <Link href="/corporate-information" className="text-accent underline underline-offset-4">
            Corporate information
          </Link>
          <Link href="/leadership" className="text-accent underline underline-offset-4">
            Leadership
          </Link>
          <Link href="/privacy-policy" className="text-accent underline underline-offset-4">
            Privacy
          </Link>
        </div>
      </Section>

      {/* 13. Insights — only shown when editor-approved articles exist (DEV-034) */}
      {posts.length > 0 && (
        <Section id="insights" tone="white" accent={["#5358A6", "#ED5735"]} eyebrow="Insights and updates" title="Latest from Sania">
          <ul className="grid gap-4 md:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <LinkCard href={`/insights/${p.slug}`} title={p.title} body={p.excerpt} cta="Read" />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* 14. Contact and enquiry */}
      <section aria-labelledby="contact-heading" data-accent="#3A4AC0,#ADB4E6,#19B194" className="py-14 md:py-20">
        <div className="container-brand">
          <div className="relative isolate overflow-hidden rounded-card bg-[linear-gradient(135deg,var(--color-royal)_0%,var(--color-royal-800)_60%,#0B0E23_100%)] px-6 py-10 text-white shadow-[0_30px_80px_-30px_color-mix(in_srgb,#3a4ac0_80%,transparent)] ring-1 ring-white/10 md:px-12 md:py-14">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 -z-10 size-96 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,#19b194_45%,transparent),transparent_65%)] blur-2xl" />
            <h2 id="contact-heading" className="text-h3 font-extrabold text-white md:text-h2">
              Let’s talk about what you need
            </h2>
            <p className="mt-4 max-w-2xl text-body text-white/85">Every enquiry is saved securely, given a reference number and reviewed by the responsible team.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <ButtonLink href="/enquiry/talent-solutions" variant="inverse">
                Submit a Hiring Requirement
              </ButtonLink>
              <ButtonLink href="/enquiry/payroll-solutions" variant="inverse">
                Request a Consultation
              </ButtonLink>
              <ButtonLink href="/partnerships" variant="inverse">
                Explore Partnerships
              </ButtonLink>
              <ButtonLink href="/contact" variant="inverse">
                Contact Sania
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: LEGAL_NAME,
          alternateName: "Sania Job Bowl",
          url: absoluteUrl("/"),
          logo: absoluteUrl("/brand/sania-logo-horizontal.svg"),
          slogan: messaging.positioning,
          // Address, CIN, phone and sameAs are added only once verified (Corporate Information gate).
        }}
      />
    </>
  );
}
