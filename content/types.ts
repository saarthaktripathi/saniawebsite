/**
 * Typed content model. All public copy lives in /content and is rendered by shared templates.
 *
 * Content rules (enforced by review, partly by tests/unit/content.test.ts):
 * - No invented statistics, client names, testimonials, certifications, fees, durations,
 *   guarantees, office addresses, phone numbers, emails or social handles.
 * - Service availability, geography, statutory and authorization statements are phrased as
 *   "confirmed during consultation / subject to agreement / subject to verification".
 * - Every href must be a route in config/routes.ts (tests/unit/links.test.ts).
 */

export type VerticalKey =
  | "talent-solutions"
  | "one-day-hiring"
  | "payroll-solutions"
  | "global-placements"
  | "educational-services"
  | "skill-academy"
  | "job-mitra";

export type PartnerKey =
  | "corporate"
  | "educational-institutions"
  | "training-institutes"
  | "job-mitra-franchise"
  | "recruitment"
  | "technology"
  | "international";

export type PlatformKey = "talent-network" | "campus-network" | "employer-services" | "partner-ecosystem";

export interface LinkRef {
  label: string;
  href: string;
}

export interface Item {
  title: string;
  body: string;
}

export interface Step {
  title: string;
  body: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface Cta {
  title: string;
  body: string;
  label: string;
  href: string;
}

/** Distinctive blocks that make each vertical page structurally different. */
export type Feature =
  | {
      type: "audienceTabs";
      title: string;
      intro?: string;
      tabs: { label: string; heading: string; points: string[]; cta?: LinkRef }[];
    }
  | {
      type: "comparison";
      title: string;
      intro?: string;
      columns: string[];
      rows: { label: string; values: string[] }[];
      note?: string;
    }
  | { type: "notice"; tone: "info" | "caution"; title: string; body: string; points?: string[] }
  | { type: "pathway"; title: string; intro?: string; stages: Step[] }
  | { type: "checklist"; title: string; intro?: string; groups: { heading: string; items: string[] }[] };

export type VerticalSectionKey =
  | "audiences"
  | "coreServices"
  | "features"
  | "serviceModels"
  | "howItWorks"
  | "eligibility"
  | "operationalProcess"
  | "sectors"
  | "connected"
  | "platform"
  | "coverage"
  | "partnership"
  | "topics"
  | "faqs";

export interface TopicSection {
  heading: string;
  body?: string;
  points?: string[];
  steps?: Step[];
}

export interface TopicContent {
  /** Must match the nested route segment in the Complete Page Map. */
  slug: string;
  title: string;
  metaDescription: string;
  summary: string;
  intro: string[];
  sections: TopicSection[];
  eligibility?: { heading?: string; items: string[] };
  procedure?: { heading?: string; steps: Step[] };
  disclosure?: string;
  /** Only used by the `faq` topic: grouped FAQs. */
  faqGroups?: { heading: string; faqs: Faq[] }[];
  related: LinkRef[];
  cta: { label: string; href: string; body: string };
}

export interface VerticalContent {
  key: VerticalKey;
  metaDescription: string;
  hero: { eyebrow: string; title: string; lead: string };
  positioning: string[];
  audiences: { title: string; intro?: string; items: Item[] };
  coreServices: { title: string; intro?: string; items: Item[] };
  serviceModels: { title: string; intro?: string; items: Item[] };
  howItWorks: { title: string; steps: Step[] };
  eligibility: { title: string; intro?: string; items: string[] };
  operationalProcess: { title: string; intro?: string; steps: Step[] };
  sectors: { title: string; intro: string; items: string[] };
  connected: { title: string; intro?: string; items: { key: VerticalKey; reason: string }[] };
  platform: { title: string; body: string };
  coverage: { title: string; summary: string; limitations: string[] };
  partnership: { title: string; body: string; label: string; href: string };
  faqs: Faq[];
  cta: Cta;
  features: Feature[];
  /** Section order for the landing page; varies per vertical. Hero and CTA are fixed. */
  sectionOrder: VerticalSectionKey[];
  topics: TopicContent[];
}

export interface PartnershipContent {
  key: PartnerKey;
  metaDescription: string;
  hero: { eyebrow: string; title: string; lead: string };
  overview: string[];
  involves: Item[];
  idealProfile: string[];
  qualification: string[];
  process: Step[];
  dueDiligence: string[];
  disclosures: string[];
  relatedVerticals: VerticalKey[];
  related: PartnerKey[];
  faqs: Faq[];
}

export interface PlatformContent {
  key: PlatformKey;
  metaDescription: string;
  hero: { eyebrow: string; title: string; lead: string };
  purpose: string[];
  /** Described as intended capabilities, never as live features. */
  plannedCapabilities: Item[];
  eligibleAudience: string[];
  privacyNote: string;
  fallback: { title: string; body: string; label: string; href: string };
  faqs: Faq[];
}

export interface SimplePageSection {
  heading: string;
  body?: string[];
  points?: string[];
  items?: Item[];
  steps?: Step[];
}

export interface SimplePage {
  title: string;
  eyebrow?: string;
  lead: string;
  metaDescription: string;
  sections: SimplePageSection[];
  cta?: Cta;
}
