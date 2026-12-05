import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { FORMS_BY_KEY } from "@/config/forms";
import { PageHero } from "@/components/content/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { db } from "@/lib/database/client";
import { REFERENCE_PATTERN, verifyConfirmationToken } from "@/lib/crm/reference";
import { pageMetadata } from "@/lib/seo";
import { logger } from "@/lib/logging/logger";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return pageMetadata("/enquiry/confirmation", { title: "Enquiry status", description: "Confirmation of your enquiry to Sania Job Bowl." }, { noindex: true });
}

type Props = { searchParams: Promise<{ ref?: string; t?: string }> };

async function lookup(ref: string | undefined, token: string | undefined) {
  if (!ref || !token || !REFERENCE_PATTERN.test(ref) || !/^[A-Za-z0-9_-]{22}$/.test(token)) return { state: "invalid" as const };
  if (!verifyConfirmationToken(ref, token)) return { state: "invalid" as const };
  try {
    // Confirms the record is actually persisted (PG-026: no fabricated success).
    const row = await db.enquiry.findUnique({ where: { reference: ref }, select: { categoryKey: true, submittedAt: true } });
    return row ? { state: "ok" as const, row } : { state: "invalid" as const };
  } catch (err) {
    logger.error("confirmation.lookup_failed", { err });
    return { state: "unavailable" as const };
  }
}

export default async function ConfirmationPage({ searchParams }: Props) {
  const { ref, t } = await searchParams;
  const result = await lookup(ref, t);
  const crumbs = [
    { label: "Contact", href: "/contact" },
    { label: "Enquiry status", href: "/enquiry/confirmation" },
  ];

  if (result.state !== "ok") {
    return (
      <>
        <PageHero crumbs={crumbs} title="We could not confirm this enquiry" lead="This confirmation link is incomplete or could not be verified." />
        <div className="container-brand py-12">
          <Notice tone="caution" title={result.state === "unavailable" ? "Status temporarily unavailable" : "No confirmed enquiry found"}>
            {result.state === "unavailable"
              ? "We could not check the status right now. If you received a reference number, your enquiry was saved — please keep it for your records."
              : "If you submitted a form and did not see a reference number, your enquiry may not have been saved. Please submit it again."}
          </Notice>
          <ButtonLink href="/contact" className="mt-8">
            Go to contact options
          </ButtonLink>
        </div>
      </>
    );
  }

  const form = FORMS_BY_KEY[result.row.categoryKey];
  const submitted = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(result.row.submittedAt);
  return (
    <>
      <PageHero crumbs={crumbs} eyebrow="Enquiry received" title="Thank you — your enquiry has been saved" lead="A member of the relevant team will review it and contact you." />
      <div className="container-brand py-12 md:py-16">
        <div className="max-w-2xl rounded-card bg-surface p-8 shadow-card md:p-10">
          <div className="flex items-start gap-4">
            <CheckCircle2 aria-hidden className="size-8 shrink-0 text-success" />
            <div>
              <p className="text-small font-bold uppercase tracking-[0.08em] text-fg-muted">Your reference</p>
              <p className="mt-1 font-mono text-h3 font-extrabold tracking-wider" aria-label={`Reference ${ref?.split("").join(" ")}`}>
                {ref}
              </p>
              <dl className="mt-6 grid gap-3 text-small sm:grid-cols-2">
                <div>
                  <dt className="font-bold">Enquiry type</dt>
                  <dd className="text-fg-soft">{form?.title ?? "Enquiry"}</dd>
                </div>
                <div>
                  <dt className="font-bold">Received</dt>
                  <dd className="text-fg-soft">{submitted} IST</dd>
                </div>
              </dl>
            </div>
          </div>
          <ul className="mt-8 list-disc space-y-2 pl-5 text-small text-fg-soft">
            <li>Please quote this reference in any follow-up.</li>
            {form?.kind === "partner" && <li>This starts a review. It is not an approval or agreement.</li>}
            <li>Sania Job Bowl will never ask you to pay a fee to secure a job or a partnership approval through an enquiry.</li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={form?.vertical ? `/verticals/${form.vertical}` : "/verticals"}>View related services</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              Back to home
            </ButtonLink>
          </div>
        </div>
        <p className="mt-6 text-small text-fg-muted">
          Changed your mind about updates? Manage your <Link href="/privacy/choices" className="font-bold text-accent underline">communication preferences</Link>.
        </p>
      </div>
    </>
  );
}
