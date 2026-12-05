import Link from "next/link";
import { notFound } from "next/navigation";
import { verticalAccents } from "@/config/brand";
import { verticals } from "@/config/verticals";
import { isVerticalKey } from "@/content/verticals";
import { PageHero } from "@/components/content/page-hero";
import { CtaBand } from "@/components/content/cta-band";
import { StatusBadge } from "@/components/ui/badge";
import { getVerifiedCity } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ city: string }> };

const AVAILABILITY = { AVAILABLE: "Available", LIMITED: "Limited availability", UNAVAILABLE: "Not available" } as const;

export async function generateMetadata({ params }: Props) {
  const { city } = await params;
  const c = await getVerifiedCity(city);
  if (!c) return { robots: { index: false } };
  // Indexed only with approved, unique local content — never a thin doorway page (V3-038, QA-011).
  return pageMetadata(
    `/locations/${city}`,
    { title: `Sania services in ${c.city}`, description: `Verified Sania Job Bowl services in ${c.city}, ${c.state}.` },
    { noindex: !(c.indexable && c.localContent) },
  );
}

export default async function CityPage({ params }: Props) {
  const { city } = await params;
  const c = await getVerifiedCity(city);
  if (!c) notFound();
  const available = c.verticals.filter((v) => v.availability !== "UNAVAILABLE" && isVerticalKey(v.verticalKey));
  return (
    <>
      <PageHero
        crumbs={[
          { label: "Find by City", href: "/locations" },
          { label: c.city, href: `/locations/${c.slug}` },
        ]}
        eyebrow={c.state}
        title={`Sania services in ${c.city}`}
        lead={c.localContent ?? `Services verified for ${c.city}. Availability is confirmed for each requirement during consultation.`}
        status={<StatusBadge label={c.coverageType === "PARTNER_HUB_AREA" ? "Served through an authorized partner hub" : "Verified service area"} />}
      />
      <div className="container-brand py-12">
        <h2 className="mb-6 text-h3 font-extrabold">Verified services</h2>
        {available.length ? (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {available.map((v) => {
              const key = v.verticalKey as keyof typeof verticals;
              return (
                <li key={key}>
                  <Link href={`/locations/${c.slug}/${key}`} className="block h-full rounded-card border-t-4 bg-surface p-6 shadow-card hover:shadow-lg" style={{ borderColor: verticalAccents[key].base }}>
                    <span className="block text-h4 font-bold">{verticals[key].name}</span>
                    <span className="mt-2 block text-small text-fg-muted">{AVAILABILITY[v.availability as keyof typeof AVAILABILITY]}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rounded-card bg-surface p-6 text-body shadow-card">No individual services have been verified for this city yet. Please send an enquiry and the team will confirm.</p>
        )}
      </div>
      <CtaBand title={`Need support in ${c.city}?`} body="Send an enquiry and the responsible team will confirm what is available." primary={{ label: "Send an enquiry", href: "/enquiry/general" }} secondary={{ label: "All locations", href: "/locations" }} />
    </>
  );
}
