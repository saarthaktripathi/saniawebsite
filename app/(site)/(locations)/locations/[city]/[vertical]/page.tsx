import { notFound } from "next/navigation";
import { verticalAccents } from "@/config/brand";
import { verticals } from "@/config/verticals";
import { isVerticalKey } from "@/content/verticals";
import { PageHero } from "@/components/content/page-hero";
import { CtaBand } from "@/components/content/cta-band";
import { StatusBadge } from "@/components/ui/badge";
import { Notice } from "@/components/ui/notice";
import { getVerifiedCity } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ city: string; vertical: string }> };

async function resolve(citySlug: string, vertical: string) {
  if (!isVerticalKey(vertical)) return null;
  const city = await getVerifiedCity(citySlug);
  const v = city?.verticals.find((x) => x.verticalKey === vertical && x.availability !== "UNAVAILABLE");
  return city && v ? { city, v, key: vertical } : null;
}

export async function generateMetadata({ params }: Props) {
  const { city, vertical } = await params;
  const r = await resolve(city, vertical);
  if (!r) return { robots: { index: false } };
  return pageMetadata(
    `/locations/${city}/${vertical}`,
    { title: `${verticals[r.key].name} in ${r.city.city}`, description: `${verticals[r.key].coreOffer} in ${r.city.city}, ${r.city.state} — verified availability.` },
    { noindex: !(r.city.indexable && r.v.localContent) },
  );
}

/** City + vertical page: only exists for a verified service in a verified city (V3-032). */
export default async function CityVerticalPage({ params }: Props) {
  const { city, vertical } = await params;
  const r = await resolve(city, vertical);
  if (!r) notFound();
  const meta = verticals[r.key];
  return (
    <>
      <PageHero
        crumbs={[
          { label: "Find by City", href: "/locations" },
          { label: r.city.city, href: `/locations/${r.city.slug}` },
          { label: meta.shortName, href: `/locations/${r.city.slug}/${r.key}` },
        ]}
        eyebrow={`${r.city.city}, ${r.city.state}`}
        title={`${meta.name} in ${r.city.city}`}
        lead={r.v.localContent ?? `${meta.coreOffer}, verified for ${r.city.city}. Exact availability is confirmed for each requirement.`}
        accent={verticalAccents[r.key].base}
        status={<StatusBadge label={r.v.availability === "LIMITED" ? "Limited availability" : "Available"} tone={r.v.availability === "LIMITED" ? "warning" : "success"} />}
      />
      <div className="container-brand py-10">
        <Notice>Requests from {r.city.city} are routed to the team responsible for this city where one has been assigned.</Notice>
      </div>
      <CtaBand title={`Request ${meta.shortName} in ${r.city.city}`} primary={meta.primaryCta} secondary={{ label: `About ${meta.shortName}`, href: `/verticals/${r.key}` }} />
    </>
  );
}
