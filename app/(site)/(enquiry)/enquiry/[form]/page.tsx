import { notFound } from "next/navigation";
import { FORMS } from "@/config/forms";
import { EnquiryPage } from "@/components/forms/enquiry-page";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

const PUBLIC_FORMS = FORMS.filter((f) => f.kind !== "partner");

export function generateStaticParams() {
  return PUBLIC_FORMS.map((f) => ({ form: f.key }));
}

type Props = { params: Promise<{ form: string }> };

export async function generateMetadata({ params }: Props) {
  const { form } = await params;
  const f = PUBLIC_FORMS.find((x) => x.key === form);
  if (!f) return {};
  return pageMetadata(f.path, { title: f.title, description: f.intro }, { noindex: false });
}

export default async function ServiceEnquiryPage({ params }: Props) {
  const { form } = await params;
  const f = PUBLIC_FORMS.find((x) => x.key === form);
  if (!f) notFound();
  return <EnquiryPage form={f} />;
}
