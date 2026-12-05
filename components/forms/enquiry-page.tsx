import Link from "next/link";
import type { FormDef } from "@/config/forms";
import { verticals } from "@/config/verticals";
import { partnershipsMeta } from "@/config/partnerships";
import { DEPARTMENTS } from "@/config/departments";
import { PageHero } from "@/components/content/page-hero";
import { Card } from "@/components/ui/card";
import { EnquiryForm } from "./enquiry-form";

export function EnquiryPage({ form }: { form: FormDef }) {
  const crumbs =
    form.kind === "partner" && form.partnerKey
      ? [
          { label: "Partnerships", href: "/partnerships" },
          { label: partnershipsMeta[form.partnerKey].name, href: `/partnerships/${form.partnerKey}` },
          { label: "Application", href: form.path },
        ]
      : [
          { label: "Contact", href: "/contact" },
          { label: form.title, href: form.path },
        ];
  const back = form.partnerKey
    ? { label: `About ${partnershipsMeta[form.partnerKey].name}`, href: `/partnerships/${form.partnerKey}` }
    : form.vertical
      ? { label: `About ${verticals[form.vertical].name}`, href: `/verticals/${form.vertical}` }
      : { label: "All contact options", href: "/contact" };

  return (
    <>
      <PageHero crumbs={crumbs} eyebrow={form.kind === "partner" ? "Partnership enquiry" : "Enquiry"} title={form.title} lead={form.intro} />
      <div className="container-brand grid gap-10 py-12 md:py-16 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <EnquiryForm form={form} />
        </div>
        <aside className="space-y-5 lg:col-span-4" aria-label="About this enquiry">
          <Card>
            <h2 className="text-h4 font-bold">What happens next</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-small text-fg-soft">
              <li>Your enquiry is saved securely and you receive a reference number.</li>
              <li>
                It is routed to the <strong>{DEPARTMENTS[form.department].name}</strong> team.
              </li>
              <li>A team member reviews it and contacts you using the details you provided.</li>
              {form.kind === "partner" && <li>Any partnership proceeds only after review, due diligence and a written agreement.</li>}
            </ol>
          </Card>
          <Card>
            <h2 className="text-h4 font-bold">Your information</h2>
            <p className="mt-3 text-small text-fg-soft">
              We use these details only to respond to this enquiry. Optional marketing updates are a separate choice. Please do not include identity documents, bank details or
              passwords.
            </p>
            <Link href="/privacy/requests" className="mt-3 inline-block text-small font-bold text-accent underline underline-offset-4">
              Your data rights
            </Link>
          </Card>
          <Link href={back.href} className="block text-small font-bold text-accent underline underline-offset-4">
            ← {back.label}
          </Link>
        </aside>
      </div>
    </>
  );
}
