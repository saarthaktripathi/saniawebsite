import type { PublicContact, PublicSocial } from "@/lib/public-data";
import { ButtonLink } from "@/components/ui/button";

const CHANNEL_LABEL = { PHONE: "Phone", EMAIL: "Email", WHATSAPP: "WhatsApp", CALLBACK: "Callback" } as const;

function hrefFor(c: PublicContact): string | null {
  if (c.channel === "PHONE") return `tel:${c.value.replace(/[^+\d]/g, "")}`;
  if (c.channel === "EMAIL") return `mailto:${c.value}`;
  if (c.channel === "WHATSAPP") return `https://wa.me/${c.value.replace(/[^\d]/g, "")}`;
  return null;
}

/**
 * Requirement-specific contact block. Shows only VERIFIED and published directory entries;
 * when none exist the secure enquiry form is the contact route (no invented numbers).
 */
export function ContactPanel({
  title,
  contacts,
  social,
  primary,
}: {
  title: string;
  contacts: PublicContact[];
  social: PublicSocial[];
  primary: { label: string; href: string };
}) {
  return (
    <section aria-labelledby="contact-panel-heading" className="bg-surface py-14 md:py-20">
      <div className="container-brand grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="mb-3 text-caption font-bold uppercase tracking-[0.08em] text-accent">Contact</p>
          <h2 id="contact-panel-heading" className="text-h3 font-extrabold md:text-h2">
            {title}
          </h2>
          <p className="mt-4 text-body text-fg-muted">
            The fastest way to reach the right team is the secure enquiry form. Every submission receives a reference number and is reviewed by a person.
          </p>
          <ButtonLink href={primary.href} size="lg" className="mt-6">
            {primary.label}
          </ButtonLink>
        </div>
        <div className="lg:col-span-7">
          {contacts.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {contacts.map((c) => {
                const href = hrefFor(c);
                return (
                  <li key={c.id} className="rounded-card bg-surface-2 p-5">
                    <p className="text-caption font-bold uppercase tracking-[0.06em] text-fg-muted">
                      {CHANNEL_LABEL[c.channel]} · {c.label}
                    </p>
                    {href ? (
                      <a href={href} className="mt-1 block break-words text-body font-bold text-accent underline underline-offset-4" {...(c.channel === "WHATSAPP" ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                        {c.value}
                      </a>
                    ) : (
                      <p className="mt-1 font-bold">{c.value}</p>
                    )}
                    {c.hours && <p className="mt-1 text-caption text-fg-muted">{c.hours}</p>}
                    {c.coverage && <p className="text-caption text-fg-muted">Coverage: {c.coverage}</p>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-card bg-surface-2 p-6 text-small text-fg-soft md:text-body">
              <p className="font-bold text-fg">Direct phone and email contacts are being verified.</p>
              <p className="mt-2">
                Sania publishes department phone numbers and email addresses only after they have been tested and are staffed. Until then, please use the enquiry form — it reaches the
                responsible team directly.
              </p>
            </div>
          )}
          {social.length > 0 && (
            <div className="mt-6">
              <p className="text-small font-bold">Official channels</p>
              <ul className="mt-2 flex flex-wrap gap-3">
                {social.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-small font-bold text-accent underline underline-offset-4">
                      {s.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
