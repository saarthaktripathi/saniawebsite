import Link from "next/link";
import type { PublicOffice } from "@/lib/public-data";
import { PageHero } from "@/components/content/page-hero";
import { Notice } from "@/components/ui/notice";
import { StatusBadge } from "@/components/ui/badge";

const KIND_LABEL: Record<string, string> = {
  REGISTERED_OFFICE: "Registered office",
  CORPORATE_OFFICE: "Corporate office",
  BRANCH_OFFICE: "Branch office",
  JOB_MITRA_HUB: "Authorized Job Mitra hub (independently operated)",
};

export function OfficeList({ offices, base, emptyTitle, emptyBody }: { offices: PublicOffice[]; base: string; emptyTitle: string; emptyBody: string }) {
  if (!offices.length) {
    return (
      <div className="container-brand py-10">
        <Notice title={emptyTitle}>{emptyBody}</Notice>
      </div>
    );
  }
  return (
    <div className="container-brand py-10">
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {offices.map((o) => (
          <li key={o.slug}>
            <Link href={`${base}/${o.slug}`} className="block h-full rounded-card bg-surface p-6 shadow-card hover:shadow-lg">
              <StatusBadge label={KIND_LABEL[o.kind] ?? o.kind} tone="neutral" />
              <span className="mt-3 block text-h4 font-bold">{o.name}</span>
              <span className="mt-1 block text-small text-fg-muted">
                {o.city}, {o.state}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OfficeDetail({ office, crumbs }: { office: PublicOffice; crumbs: { label: string; href: string }[] }) {
  const mapQuery = encodeURIComponent([...office.addressLines, office.city, office.state, office.postalCode].filter(Boolean).join(", "));
  return (
    <>
      <PageHero crumbs={crumbs} eyebrow={KIND_LABEL[office.kind]} title={office.name} lead={`${office.city}, ${office.state}`} />
      <div className="container-brand grid gap-6 py-12 md:grid-cols-2">
        <section className="rounded-card bg-surface p-6 shadow-card" aria-labelledby="addr">
          <h2 id="addr" className="text-h4 font-bold">
            Address
          </h2>
          <address className="mt-3 not-italic text-body">
            {office.addressLines.map((l) => (
              <span key={l} className="block">
                {l}
              </span>
            ))}
            <span className="block">
              {office.city}, {office.state} {office.postalCode}
            </span>
          </address>
          <a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-small font-bold text-accent underline">
            Get directions<span className="sr-only"> (opens Google Maps in a new tab)</span>
          </a>
        </section>
        <section className="rounded-card bg-surface p-6 shadow-card" aria-labelledby="contact">
          <h2 id="contact" className="text-h4 font-bold">
            Hours and contact
          </h2>
          <dl className="mt-3 space-y-2 text-body">
            {office.hours && (
              <div>
                <dt className="text-small font-bold">Hours</dt>
                <dd>{office.hours}</dd>
              </div>
            )}
            {office.phone && (
              <div>
                <dt className="text-small font-bold">Phone</dt>
                <dd>
                  <a href={`tel:${office.phone.replace(/[^+\d]/g, "")}`} className="text-accent underline">
                    {office.phone}
                  </a>
                </dd>
              </div>
            )}
            {office.email && (
              <div>
                <dt className="text-small font-bold">Email</dt>
                <dd>
                  <a href={`mailto:${office.email}`} className="text-accent underline">
                    {office.email}
                  </a>
                </dd>
              </div>
            )}
            {office.operatorName && (
              <div>
                <dt className="text-small font-bold">Operated by</dt>
                <dd>{office.operatorName}</dd>
              </div>
            )}
          </dl>
          {office.services.length > 0 && (
            <>
              <h3 className="mt-5 text-small font-bold">Services at this location</h3>
              <ul className="mt-2 list-disc pl-5 text-small">
                {office.services.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}
