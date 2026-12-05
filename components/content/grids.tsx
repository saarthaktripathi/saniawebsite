import { verticalAccents } from "@/config/brand";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "@/config/partnerships";
import { platformsMeta, platformStatusLabel } from "@/config/platforms";
import { FORMS } from "@/config/forms";
import { DEPARTMENTS } from "@/config/departments";
import { getContacts, getPlatforms } from "@/lib/public-data";
import { LinkCard } from "@/components/ui/card";
import { GenerativeArt } from "@/components/art/generative-art";
import { StatusBadge } from "@/components/ui/badge";
import { ContactPanel } from "@/components/verticals/contact-panel";

function Wrap({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="bg-surface py-12 md:py-16">
      <div className="container-brand">
        <h2 className="mb-6 text-h3 font-extrabold md:text-[2rem]">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export function VerticalGrid({ title = "Explore the seven verticals", only }: { title?: string; only?: (typeof VERTICAL_ORDER)[number][] }) {
  const keys = only ?? VERTICAL_ORDER;
  return (
    <Wrap title={title}>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="stagger">
        {keys.map((k) => (
          <li key={k}>
            <LinkCard
              href={`/verticals/${k}`}
              title={verticals[k].name}
              body={`${verticals[k].coreOffer}. For ${verticals[k].primaryAudience.toLowerCase()}.`}
              accent={verticalAccents[k].base}
              meta={<StatusBadge label={verticals[k].statusLabel} tone="neutral" />}
              cta={`Explore ${verticals[k].shortName}`}
              media={
                <div className="size-full p-1" style={{ backgroundColor: verticalAccents[k].base }}>
                  <GenerativeArt vertical={k} />
                </div>
              }
            />
          </li>
        ))}
      </ul>
    </Wrap>
  );
}

export function PartnerGrid() {
  return (
    <Wrap title="Choose your partnership type">
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-reveal="stagger">
        {PARTNERSHIP_ORDER.map((k) => (
          <li key={k}>
            <LinkCard href={`/partnerships/${k}`} title={partnershipsMeta[k].name} body={partnershipsMeta[k].summary} cta="Requirements and process" />
          </li>
        ))}
      </ul>
    </Wrap>
  );
}

export async function PlatformGrid() {
  const platforms = await getPlatforms();
  return (
    <Wrap title="The four platforms">
      <ul className="grid gap-4 md:grid-cols-2">
        {platforms.map((p) => (
          <li key={p.key}>
            <LinkCard
              href={platformsMeta[p.key].route}
              title={p.name}
              body={`${p.description} Audience: ${p.audience}.`}
              meta={<StatusBadge label={platformStatusLabel[p.status]} tone={p.status === "LIVE" ? "success" : "info"} />}
              cta="Status and details"
            />
          </li>
        ))}
      </ul>
    </Wrap>
  );
}

export function FormsGrid() {
  return (
    <Wrap title="All enquiry forms">
      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {FORMS.map((f) => (
          <li key={f.key}>
            <LinkCard href={f.path} title={f.title} body={`Goes to: ${DEPARTMENTS[f.department].name}`} cta="Open form" headingLevel={3} />
          </li>
        ))}
      </ul>
    </Wrap>
  );
}

export async function CorporateContacts() {
  const contacts = await getContacts();
  return <ContactPanel title="Verified contact details" contacts={contacts} social={[]} primary={{ label: "Send a general enquiry", href: "/enquiry/general" }} />;
}
