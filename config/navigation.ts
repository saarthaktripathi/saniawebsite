import { VERTICAL_ORDER, verticals } from "./verticals";
import { PARTNERSHIP_ORDER, partnershipsMeta } from "./partnerships";
import { PLATFORM_ORDER, platformsMeta } from "./platforms";

export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

export interface NavSection {
  label: string;
  href: string;
  /** "mega" renders the seven-vertical mega menu. */
  kind: "list" | "mega";
  links: NavLink[];
}

/** Six-section primary navigation with the seven-vertical mega menu (V3-013). */
export const PRIMARY_NAV: NavSection[] = [
  {
    label: "Company",
    href: "/about",
    kind: "list",
    links: [
      { label: "About Sania", href: "/about", description: "Purpose, vision, mission and how we operate" },
      { label: "Leadership", href: "/leadership" },
      { label: "Company Profile", href: "/company-profile" },
      { label: "Corporate Information", href: "/corporate-information" },
      { label: "Careers", href: "/careers" },
      { label: "Insights", href: "/insights" },
    ],
  },
  {
    label: "Verticals",
    href: "/verticals",
    kind: "mega",
    links: VERTICAL_ORDER.map((k) => ({ label: verticals[k].shortName, href: `/verticals/${k}`, description: verticals[k].coreOffer })),
  },
  {
    label: "Business",
    href: "/business",
    kind: "list",
    links: [
      { label: "Business Solutions", href: "/business", description: "Workforce services for employers" },
      { label: "Business in India", href: "/business/india" },
      { label: "International Business", href: "/business/international" },
      { label: "Find Your Sania Solution", href: "/find-your-sania-solution" },
      { label: "Find by City", href: "/locations" },
    ],
  },
  {
    label: "Partnerships",
    href: "/partnerships",
    kind: "list",
    links: [
      { label: "Partnership Hub", href: "/partnerships" },
      ...PARTNERSHIP_ORDER.map((k) => ({ label: partnershipsMeta[k].name, href: `/partnerships/${k}` })),
    ],
  },
  {
    label: "Digital Ecosystem",
    href: "/platforms",
    kind: "list",
    links: [
      { label: "Platform Overview", href: "/platforms" },
      ...PLATFORM_ORDER.map((k) => ({ label: platformsMeta[k].name.replace("Sania ", ""), href: platformsMeta[k].route })),
    ],
  },
  {
    label: "Support",
    href: "/contact",
    kind: "list",
    links: [
      { label: "Contact Sania", href: "/contact" },
      { label: "Customer Support", href: "/support" },
      { label: "Search", href: "/search" },
      { label: "Grievance", href: "/grievance" },
      { label: "Data Rights Requests", href: "/privacy/requests" },
    ],
  },
];

export const FOOTER_COLUMNS: { heading: string; links: NavLink[] }[] = [
  {
    heading: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Leadership", href: "/leadership" },
      { label: "Company Profile", href: "/company-profile" },
      { label: "Corporate Information", href: "/corporate-information" },
      { label: "Careers", href: "/careers" },
      { label: "Insights", href: "/insights" },
    ],
  },
  {
    heading: "Verticals",
    links: VERTICAL_ORDER.map((k) => ({ label: verticals[k].name, href: `/verticals/${k}` })),
  },
  {
    heading: "Partner & Explore",
    links: [
      { label: "Partnerships", href: "/partnerships" },
      { label: "Digital Ecosystem", href: "/platforms" },
      { label: "Business Solutions", href: "/business" },
      { label: "Find by City", href: "/locations" },
      { label: "Verified Offices", href: "/offices" },
      { label: "Job Mitra Hubs", href: "/job-mitra/locations" },
    ],
  },
  {
    heading: "Help",
    links: [
      { label: "Contact", href: "/contact" },
      { label: "Support", href: "/support" },
      { label: "Search", href: "/search" },
      { label: "Find Your Solution", href: "/find-your-sania-solution" },
      { label: "Security", href: "/security" },
    ],
  },
];

export const LEGAL_LINKS: NavLink[] = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Use", href: "/terms-of-use" },
  { label: "Cookies", href: "/privacy/cookies" },
  { label: "Communication Preferences", href: "/privacy/choices" },
  { label: "Data Rights Requests", href: "/privacy/requests" },
  { label: "Grievance", href: "/grievance" },
];
