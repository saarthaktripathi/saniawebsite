import { notFound } from "next/navigation";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { isVerticalKey, verticalContent } from "@/content/verticals";
import { VerticalLanding } from "@/components/verticals/vertical-landing";
import { getContacts, getContentOverride, getPlatform, getPublishedFaqs, getSocialAccounts } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl, LEGAL_NAME } from "@/lib/site";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return VERTICAL_ORDER.map((vertical) => ({ vertical }));
}

type Props = { params: Promise<{ vertical: string }> };

export async function generateMetadata({ params }: Props) {
  const { vertical } = await params;
  if (!isVerticalKey(vertical)) return {};
  const c = verticalContent[vertical];
  return pageMetadata(`/verticals/${vertical}`, { title: verticals[vertical].name, description: c.metaDescription });
}

export default async function VerticalPage({ params }: Props) {
  const { vertical } = await params;
  if (!isVerticalKey(vertical)) notFound();
  const c = verticalContent[vertical];
  const meta = verticals[vertical];
  const path = `/verticals/${vertical}`;
  const [override, platform, contacts, social, extraFaqs] = await Promise.all([
    getContentOverride(path),
    meta.platform.key ? getPlatform(meta.platform.key) : Promise.resolve(null),
    getContacts({ departmentKey: meta.department }),
    getSocialAccounts(vertical),
    getPublishedFaqs(vertical),
  ]);
  return (
    <>
      <VerticalLanding
        c={c}
        platform={platform}
        contacts={contacts}
        social={social}
        extraFaqs={extraFaqs}
        title={override.title || c.hero.title}
        lead={override.lead || c.hero.lead}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: meta.name,
          serviceType: meta.coreOffer,
          description: c.metaDescription,
          url: absoluteUrl(path),
          provider: { "@type": "Organization", name: LEGAL_NAME, url: absoluteUrl("/") },
        }}
      />
    </>
  );
}
