import Link from "next/link";
import { notFound } from "next/navigation";
import { partnerships } from "@/content/partnerships";
import type { PartnerKey } from "@/content/types";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "@/config/partnerships";
import { verticalAccents } from "@/config/brand";
import { verticals } from "@/config/verticals";
import { PageHero } from "@/components/content/page-hero";
import { ModelHero } from "@/components/models/model-hero";
import { MODEL_ACCENTS } from "@/components/models/accents";
import { CtaBand } from "@/components/content/cta-band";
import { Accordion } from "@/components/ui/accordion";
import { ButtonLink } from "@/components/ui/button";
import { Card, LinkCard } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { Section } from "@/components/ui/section";
import { CheckList, Steps } from "@/components/ui/steps";
import { getContentOverride, getPublishedFaqs } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return PARTNERSHIP_ORDER.map((type) => ({ type }));
}

type Props = { params: Promise<{ type: string }> };

function isPartnerKey(v: string): v is PartnerKey {
  return Object.hasOwn(partnerships, v);
}

export async function generateMetadata({ params }: Props) {
  const { type } = await params;
  if (!isPartnerKey(type)) return {};
  return pageMetadata(`/partnerships/${type}`, { title: `${partnershipsMeta[type].name} Partnership`, description: partnerships[type].metaDescription });
}

/** Partnership page with the ten required elements (overview → FAQs) and its own enquiry form. */
export default async function PartnershipPage({ params }: Props) {
  const { type } = await params;
  if (!isPartnerKey(type)) notFound();
  const p = partnerships[type];
  const meta = partnershipsMeta[type];
  const path = `/partnerships/${type}`;
  const [override, extraFaqs] = await Promise.all([getContentOverride(path), getPublishedFaqs(`partner:${type}`)]);

  return (
    <>
      <PageHero
        crumbs={[
          { label: "Partnerships", href: "/partnerships" },
          { label: meta.name, href: path },
        ]}
        eyebrow={p.hero.eyebrow}
        title={override.title || p.hero.title}
        lead={override.lead || p.hero.lead}
        actions={
          <>
            <ButtonLink href={meta.formHref} size="lg">
              Submit an application
            </ButtonLink>
            <ButtonLink href="#process" variant="secondary" size="lg">
              See the process
            </ButtonLink>
          </>
        }
        aside={<ModelHero variant={type} accent={MODEL_ACCENTS[type]} />}
      />

      <Section id="overview" tone="default" eyebrow="1 · Overview" title="Partnership overview">
        <div className="max-w-3xl space-y-4 text-body text-fg-soft">
          {p.overview.map((x) => (
            <p key={x.slice(0, 40)}>{x}</p>
          ))}
        </div>
      </Section>

      <Section id="involves" tone="white" eyebrow="2 · Collaboration" title="What the collaboration involves">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {p.involves.map((i) => (
            <Card key={i.title} className="h-full bg-surface-2 shadow-none">
              <h3 className="text-h4 font-bold">{i.title}</h3>
              <p className="mt-2 text-small text-fg-soft md:text-body">{i.body}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section id="profile" tone="default" eyebrow="3–4 · Fit" title="Ideal partner profile and qualification requirements">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 text-h4 font-bold">Ideal partner profile</h3>
            <CheckList items={p.idealProfile} columns={1} />
          </div>
          <div>
            <h3 className="mb-4 text-h4 font-bold">Qualification requirements</h3>
            <CheckList items={p.qualification} columns={1} />
          </div>
        </div>
      </Section>

      <Section id="process" tone="white" eyebrow="5 · Process" title="Partnership process">
        <Steps steps={p.process} />
      </Section>

      <Section id="due-diligence" tone="default" eyebrow="6–7 · Safeguards" title="Due diligence and disclosures">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 text-h4 font-bold">Due diligence</h3>
            <CheckList items={p.dueDiligence} columns={1} />
          </div>
          <div className="space-y-4">
            <h3 className="text-h4 font-bold">Applicable disclosures</h3>
            {p.disclosures.map((d) => (
              <Notice key={d.slice(0, 40)} tone="caution">
                {d}
              </Notice>
            ))}
          </div>
        </div>
      </Section>

      <Section id="apply" tone="white" eyebrow="8 · Enquiry" title="Start your application">
        <Card className="flex flex-col gap-6 bg-surface-2 shadow-none md:flex-row md:items-center md:justify-between">
          <p className="max-w-2xl text-body text-fg-soft">
            Use the dedicated {meta.name.toLowerCase()} form so your enquiry reaches the right team. Submitting starts a review — it is not an approval or agreement.
          </p>
          <ButtonLink href={meta.formHref} size="lg">
            Open the application form
          </ButtonLink>
        </Card>
      </Section>

      <Section id="related" tone="default" eyebrow="9 · Related" title="Related partnerships and verticals">
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {p.related.map((r) => (
            <li key={r}>
              <LinkCard href={`/partnerships/${r}`} title={partnershipsMeta[r].name} body={partnershipsMeta[r].summary} cta="View partnership" />
            </li>
          ))}
          {p.relatedVerticals.map((v) => (
            <li key={v}>
              <LinkCard href={`/verticals/${v}`} title={verticals[v].name} body={verticals[v].coreOffer} accent={verticalAccents[v].base} cta="Explore vertical" />
            </li>
          ))}
        </ul>
      </Section>

      <Section id="faqs" tone="white" eyebrow="10 · FAQs" title="Frequently asked questions">
        <Accordion items={[...p.faqs, ...extraFaqs]} />
        <p className="mt-6 text-small text-fg-muted">
          How partner information is handled: <Link href="/privacy/partners" className="font-bold text-accent underline">Partner Privacy Notice</Link>.
        </p>
      </Section>

      <CtaBand title={`Interested in a ${meta.shortName.toLowerCase()} partnership?`} body="Every partnership begins with an enquiry and is confirmed only through a written agreement." primary={{ label: "Submit an application", href: meta.formHref }} secondary={{ label: "All partnerships", href: "/partnerships" }} />
    </>
  );
}
