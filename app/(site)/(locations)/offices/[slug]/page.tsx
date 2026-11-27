import { notFound } from "next/navigation";
import { OfficeDetail } from "@/components/locations/office-views";
import { getOffice } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const o = await getOffice("corporate", slug);
  if (!o) return { robots: { index: false } };
  return pageMetadata(`/offices/${slug}`, { title: `${o.name} — ${o.city}`, description: `Address, hours and contact details for ${o.name}, ${o.city}.` });
}

export default async function OfficePage({ params }: Props) {
  const { slug } = await params;
  const o = await getOffice("corporate", slug);
  if (!o) notFound();
  return (
    <OfficeDetail
      office={o}
      crumbs={[
        { label: "Verified Offices", href: "/offices" },
        { label: o.name, href: `/offices/${o.slug}` },
      ]}
    />
  );
}
