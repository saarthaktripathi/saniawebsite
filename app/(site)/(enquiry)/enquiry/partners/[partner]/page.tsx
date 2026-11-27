import { notFound } from "next/navigation";
import { FORMS } from "@/config/forms";
import { EnquiryPage } from "@/components/forms/enquiry-page";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

const PARTNER_FORMS = FORMS.filter((f) => f.kind === "partner");

export function generateStaticParams() {
  return PARTNER_FORMS.map((f) => ({ partner: f.key }));
}

type Props = { params: Promise<{ partner: string }> };

export async function generateMetadata({ params }: Props) {
  const { partner } = await params;
  const f = PARTNER_FORMS.find((x) => x.key === partner);
  if (!f) return {};
  return pageMetadata(f.path, { title: f.title, description: f.intro });
}

export default async function PartnerEnquiryPage({ params }: Props) {
  const { partner } = await params;
  const f = PARTNER_FORMS.find((x) => x.key === partner);
  if (!f) notFound();
  return <EnquiryPage form={f} />;
}
