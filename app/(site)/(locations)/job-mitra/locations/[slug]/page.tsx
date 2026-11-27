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
  const o = await getOffice("hub", slug);
  if (!o) return { robots: { index: false } };
  return pageMetadata(`/job-mitra/locations/${slug}`, { title: `${o.name} — Job Mitra hub, ${o.city}`, description: `Authorized Sania Job Mitra hub in ${o.city}, operated by ${o.operatorName ?? "an authorized partner"}.` });
}

export default async function HubPage({ params }: Props) {
  const { slug } = await params;
  const o = await getOffice("hub", slug);
  if (!o) notFound();
  return (
    <OfficeDetail
      office={o}
      crumbs={[
        { label: "Job Mitra Hubs", href: "/job-mitra/locations" },
        { label: o.name, href: `/job-mitra/locations/${o.slug}` },
      ]}
    />
  );
}
