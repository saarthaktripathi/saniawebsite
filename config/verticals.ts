import type { PlatformKey, VerticalKey } from "@/content/types";
import type { DepartmentKey } from "./departments";

/**
 * Seven-vertical registry. Source: workbook "Vertical Connections", "Page-by-Page QA" (service
 * label) and "Complete Page Map" (audience, owner). Operational status is the workbook's
 * *declared* status and remains unverified until the "Operating Capability" release gate passes.
 */
export type OperationalStatus = "operational-supported-areas" | "limited-pilot" | "developing";

export interface VerticalMeta {
  key: VerticalKey;
  name: string;
  shortName: string;
  /** Approved one-line core offer (Vertical Connections). */
  coreOffer: string;
  primaryAudience: string;
  operationalStatus: OperationalStatus;
  /** Public status label (Page-by-Page QA "Service label"). */
  statusLabel: string;
  connected: VerticalKey[];
  platform: { key: PlatformKey | null; note: string };
  primaryCta: { label: string; href: string };
  department: DepartmentKey;
  ownerRole: string;
}

export const VERTICAL_ORDER: VerticalKey[] = [
  "talent-solutions",
  "one-day-hiring",
  "payroll-solutions",
  "global-placements",
  "educational-services",
  "skill-academy",
  "job-mitra",
];

export const verticals: Record<VerticalKey, VerticalMeta> = {
  "talent-solutions": {
    key: "talent-solutions",
    name: "Sania Talent Solutions",
    shortName: "Talent Solutions",
    coreOffer: "Recruitment and candidate sourcing",
    primaryAudience: "Employers and candidates",
    operationalStatus: "operational-supported-areas",
    statusLabel: "Operating service · availability to confirm",
    connected: ["payroll-solutions", "one-day-hiring", "skill-academy"],
    platform: { key: "talent-network", note: "Talent Network — in development" },
    primaryCta: { label: "Submit a hiring requirement", href: "/enquiry/talent-solutions" },
    department: "recruitment",
    ownerRole: "Recruitment Lead",
  },
  "one-day-hiring": {
    key: "one-day-hiring",
    name: "Sania One Day Hiring",
    shortName: "One Day Hiring",
    coreOffer: "One-day, event and recurring staffing",
    primaryAudience: "Employers needing flexible, short-term workforce",
    operationalStatus: "operational-supported-areas",
    statusLabel: "Operating in supported locations",
    connected: ["talent-solutions", "payroll-solutions"],
    platform: { key: "employer-services", note: "Employer Services — planned" },
    primaryCta: { label: "Request flexible workforce", href: "/enquiry/one-day-hiring" },
    department: "deployment-operations",
    ownerRole: "Deployment Manager",
  },
  "payroll-solutions": {
    key: "payroll-solutions",
    name: "Sania Payroll Solutions",
    shortName: "Payroll Solutions",
    coreOffer: "Payroll and workforce administration",
    primaryAudience: "Employers, HR and finance teams",
    operationalStatus: "limited-pilot",
    statusLabel: "Consultation available · operating scope to verify",
    connected: ["talent-solutions", "one-day-hiring"],
    platform: { key: "employer-services", note: "Employer Services — planned" },
    primaryCta: { label: "Request a payroll consultation", href: "/enquiry/payroll-solutions" },
    department: "payroll-finance",
    ownerRole: "Finance Lead",
  },
  "global-placements": {
    key: "global-placements",
    name: "Sania Global Placements",
    shortName: "Global Placements",
    coreOffer: "International employer partnerships",
    primaryAudience: "International employers and authorized partners",
    operationalStatus: "developing",
    statusLabel: "Partnership initiative in development",
    connected: ["talent-solutions", "educational-services"],
    platform: { key: "partner-ecosystem", note: "Partner Ecosystem — planned" },
    primaryCta: { label: "Send an international business enquiry", href: "/enquiry/global-placements" },
    department: "international-partnerships",
    ownerRole: "Global Partnerships",
  },
  "educational-services": {
    key: "educational-services",
    name: "Sania Educational Services",
    shortName: "Educational Services",
    coreOffer: "Institutional and campus programs",
    primaryAudience: "Colleges, institutions and students",
    operationalStatus: "developing",
    statusLabel: "Institutional partnerships developing",
    connected: ["talent-solutions", "skill-academy"],
    platform: { key: "campus-network", note: "Campus Network — in development" },
    primaryCta: { label: "Explore institutional partnership", href: "/partnerships/educational-institutions" },
    department: "institutional-partnerships",
    ownerRole: "Institutional Partnerships",
  },
  "skill-academy": {
    key: "skill-academy",
    name: "Sania Skill Academy",
    shortName: "Skill Academy",
    coreOffer: "Training partnerships",
    primaryAudience: "Training providers and learners",
    operationalStatus: "developing",
    statusLabel: "Partner ecosystem developing",
    connected: ["educational-services", "talent-solutions", "job-mitra"],
    platform: { key: "campus-network", note: "Campus Network / Talent Network as eligible" },
    primaryCta: { label: "Explore training partnership", href: "/partnerships/training-institutes" },
    department: "training-partnerships",
    ownerRole: "Training Partnerships",
  },
  "job-mitra": {
    key: "job-mitra",
    name: "Sania Job Mitra",
    shortName: "Job Mitra",
    coreOffer: "Local employment assistance hubs",
    primaryAudience: "Local entrepreneurs and job seekers",
    operationalStatus: "developing",
    statusLabel: "Franchise network in development",
    connected: ["talent-solutions", "skill-academy", "one-day-hiring"],
    platform: { key: "partner-ecosystem", note: "Partner Ecosystem — planned" },
    primaryCta: { label: "Explore Job Mitra franchise", href: "/partnerships/job-mitra-franchise" },
    department: "franchise-development",
    ownerRole: "Franchise Development",
  },
};

export function verticalHref(key: VerticalKey): string {
  return `/verticals/${key}`;
}

export const operationalStatusText: Record<OperationalStatus, string> = {
  "operational-supported-areas": "Operational in supported areas",
  "limited-pilot": "Limited / pilot",
  developing: "Developing",
};
