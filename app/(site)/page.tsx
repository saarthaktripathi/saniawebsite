import Image from "next/image";
import Link from "next/link";
import { logos, messaging, verticalAccents } from "@/config/brand";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "@/config/partnerships";
import { platformsMeta, platformStatusLabel } from "@/config/platforms";
import { verticalContent } from "@/content/verticals";
import { ButtonLink } from "@/components/ui/button";
import { LinkCard, Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Section } from "@/components/ui/section";
import { Steps } from "@/components/ui/steps";
import { StakeholderSelector } from "@/components/homepage/stakeholder-selector";
import { EcosystemDiagram } from "@/components/homepage/ecosystem-diagram";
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
      {/* 2–3. Hero with primary and secondary calls to action */}
      <section aria-labelledby="hero-heading" className="bg-white">
        <div className="container-brand grid gap-12 py-14 md:py-20 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="mb-5 text-caption font-bold uppercase tracking-[0.08em] text-royal">Integrated Workforce &amp; Employment Solutions</p>
            <h1 id="hero-heading" className="text-h1">
              {override.title || messaging.positioning}
            </h1>
            <p className="mt-6 max-w-2xl text-body text-ink-600 md:text-lead">{override.lead || messaging.overview}</p>
            <p className="mt-4 text-small font-bold text-ink-700">{messaging.pillars}</p>
            <div className="mt-8 flex flex-wrap gap-3 max-sm:*:w-full">
              <ButtonLink href="/verticals" size="lg">
                Explore Our Services
              </ButtonLink>
              <ButtonLink href="/enquiry/talent-solutions" variant="secondary" size="lg">
                Submit a Hiring Requirement
              </ButtonLink>
            </div>
          </div>
          <div className="lg:col-span-5">
            {/* Primary logo on Royal Blue, as presented in the brand book (p.10). */}
            <div className="grid place-items-center rounded-card bg-royal px-8 py-10 sm:py-16 md:py-20">
              <Image src={logos.horizontalWhite.src} alt="" width={320} height={73} unoptimized priority className="h-auto w-full max-w-[320px]" />
            </div>
            <ul className="mt-3 grid grid-cols-7 gap-1.5" aria-label="The seven Sania verticals">
              {VERTICAL_ORDER.map((k) => (
                <li key={k} className="h-3 rounded-full" style={{ backgroundColor: verticalAccents[k].base }}>
                  <span className="sr-only">{verticals[k].name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Stakeholder discovery selector */}
      <Section id="audiences" tone="default" eyebrow="Find your path" title="I am a…" intro="Choose who you are to see the services, programs and next steps most relevant to you.">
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

      {/* 5. Seven verticals */}
      <Section id="verticals" tone="white" eyebrow={messaging.ecosystem} title="Seven specialized verticals" intro="Each vertical focuses on one part of the employment journey. Together they work as one connected ecosystem.">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {VERTICAL_ORDER.map((k) => (
            <li key={k}>
              <LinkCard
                href={`/verticals/${k}`}
                title={verticals[k].name}
                body={verticals[k].coreOffer}
                accent={verticalAccents[k].base}
                meta={<StatusBadge label={verticals[k].statusLabel} tone="neutral" />}
                cta={`Explore ${verticals[k].shortName}`}
              />
            </li>
          ))}
          <li>
            <div className="flex h-full flex-col justify-center rounded-card bg-royal p-8 text-white">
              <p className="text-h4 font-extrabold text-white">Not sure where to start?</p>
              <p className="mt-2 text-small text-white/90">Answer two quick questions and we will point you to the right team.</p>
              <ButtonLink href="/find-your-sania-solution" variant="inverse" className="mt-5 self-start">
                Find your solution
              </ButtonLink>
            </div>
          </li>
        </ul>
      </Section>

      {/* 6. Connected ecosystem */}
      <Section id="ecosystem" tone="default" eyebrow="How it connects" title="One company. One connected ecosystem." intro={messaging.workThatWorksLead}>
        <EcosystemDiagram platforms={platforms} />
      </Section>

      {/* 7. How Sania works */}
      <Section id="how" tone="royal" eyebrow="How Sania works" title="From first enquiry to connected delivery">
        <Steps steps={HOW_IT_WORKS} tone="dark" />
      </Section>

      {/* 8. Industries and workforce solutions */}
      <Section id="industries" tone="white" eyebrow="Industries and workforce solutions" title="Workforce support across sectors" intro="Sector coverage is confirmed for each requirement during consultation.">
        <div className="grid gap-8 lg:grid-cols-12">
          <ul className="flex flex-wrap content-start gap-3 lg:col-span-7">
            {sectors.map((s) => (
              <li key={s} className="rounded-full bg-athens px-4 py-2 text-small font-semibold">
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
              <Link key={k} href={`/verticals/${k}`} className="flex items-center justify-between rounded-control bg-athens p-4 font-bold hover:bg-royal-50">
                {t}
                <span aria-hidden>→</span>
              </Link>
            ))}
          </div>
        </div>
      </Section>

      {/* 9. Digital platforms */}
      <Section id="platforms" tone="default" eyebrow="Digital ecosystem" title="Four platforms in development" intro="Platform status is shown as it truly is. Sign-in links appear only once a platform is released and verified.">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {platforms.map((p) => (
            <li key={p.key}>
              <LinkCard href={platformsMeta[p.key].route} title={p.name} body={p.description} meta={<StatusBadge label={platformStatusLabel[p.status]} />} cta="Platform details" />
            </li>
          ))}
        </ul>
      </Section>

      {/* 10. Partnership opportunities */}
      <Section id="partnerships" tone="white" eyebrow="Partnership opportunities" title="Grow with Sania" intro="Seven partnership routes, each with clear qualification, due diligence and a written agreement. Applying is never the same as approval.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PARTNERSHIP_ORDER.map((k) => (
            <li key={k}>
              <Link href={`/partnerships/${k}`} className="flex h-full flex-col rounded-control bg-athens p-5 hover:bg-royal-50">
                <span className="font-bold">{partnershipsMeta[k].name}</span>
                <span className="mt-1 text-caption text-ink-600">{partnershipsMeta[k].summary}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/partnerships" className="flex h-full items-center justify-center rounded-control bg-ink p-5 font-bold text-white hover:bg-ink-700">
              Explore partnerships →
            </Link>
          </li>
        </ul>
      </Section>

      {/* 11. Verified service coverage */}
      <Section id="coverage" tone="default" eyebrow="Service coverage" title="Verified locations only">
        <Card className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            {cities.length > 0 ? (
              <p className="text-body text-ink-700">
                Sania services are currently verified in <strong>{cities.length}</strong> {cities.length === 1 ? "city" : "cities"}:{" "}
                {cities.map((c) => c.city).join(", ")}. Availability differs by vertical.
              </p>
            ) : (
              <p className="text-body text-ink-700">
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
      <Section id="trust" tone="white" eyebrow="About Sania Job Bowl" title={messaging.tagline}>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="bg-athens shadow-none">
            <h3 className="text-h4 font-bold">Our mission</h3>
            <p className="mt-2 text-small text-ink-700 md:text-body">{messaging.mission}</p>
          </Card>
          <Card className="bg-athens shadow-none">
            <h3 className="text-h4 font-bold">Our vision</h3>
            <p className="mt-2 text-small text-ink-700 md:text-body">{messaging.vision}</p>
          </Card>
          <Card className="bg-athens shadow-none">
            <h3 className="text-h4 font-bold">Our commitments</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-small text-ink-700">
              <li>No job or partnership is ever “guaranteed” for a fee.</li>
              <li>We publish only verified contacts, offices and claims.</li>
              <li>Your enquiry data is used only to respond to you.</li>
            </ul>
          </Card>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-small font-bold">
          <Link href="/about" className="text-royal underline underline-offset-4">
            About Sania
          </Link>
          <Link href="/corporate-information" className="text-royal underline underline-offset-4">
            Corporate information
          </Link>
          <Link href="/leadership" className="text-royal underline underline-offset-4">
            Leadership
          </Link>
          <Link href="/privacy-policy" className="text-royal underline underline-offset-4">
            Privacy
          </Link>
        </div>
      </Section>

      {/* 13. Insights — only shown when editor-approved articles exist (DEV-034) */}
      {posts.length > 0 && (
        <Section id="insights" tone="default" eyebrow="Insights and updates" title="Latest from Sania">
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
      <section aria-labelledby="contact-heading" className="bg-athens py-14 md:py-20">
        <div className="container-brand">
          <div className="rounded-card bg-ink px-6 py-10 text-white md:px-12 md:py-14">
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
