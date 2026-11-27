import type { PlatformKey, VerticalKey } from "@/content/types";

/**
 * Platform registry defaults. Source: workbook "App & Social Registry".
 * These are seed values only — the live status and verified URL come from the PlatformRegistry
 * table (admin-managed). A login/download action renders only when status is "LIVE" AND a URL
 * has been verified by an authorized administrator (V3-044, QA-005).
 */
export type PlatformStatus = "IN_DEVELOPMENT" | "PLANNED" | "PILOT" | "LIVE" | "SUSPENDED";

export interface PlatformMeta {
  key: PlatformKey;
  name: string;
  audience: string;
  description: string;
  defaultStatus: PlatformStatus;
  verticals: VerticalKey[];
  route: string;
  securityGate: string;
}

export const PLATFORM_ORDER: PlatformKey[] = ["talent-network", "campus-network", "employer-services", "partner-ecosystem"];

export const platformsMeta: Record<PlatformKey, PlatformMeta> = {
  "talent-network": {
    key: "talent-network",
    name: "Sania Talent Network",
    audience: "Candidates",
    description: "A candidate-facing platform for discovering opportunities across Sania services.",
    defaultStatus: "IN_DEVELOPMENT",
    verticals: ["talent-solutions", "skill-academy", "job-mitra"],
    route: "/platforms/talent-network",
    securityGate: "Candidate privacy and login tests",
  },
  "campus-network": {
    key: "campus-network",
    name: "Sania Campus Network",
    audience: "Students and institutions",
    description: "A platform connecting students and institutions with campus programs and internships.",
    defaultStatus: "IN_DEVELOPMENT",
    verticals: ["educational-services", "skill-academy"],
    route: "/platforms/campus-network",
    securityGate: "Student data and minor protections",
  },
  "employer-services": {
    key: "employer-services",
    name: "Sania Employer Services",
    audience: "Employers",
    description: "A business-facing platform for employers using Sania workforce services.",
    defaultStatus: "PLANNED",
    verticals: ["talent-solutions", "one-day-hiring", "payroll-solutions"],
    route: "/platforms/employer-services",
    securityGate: "Tenancy and authorization",
  },
  "partner-ecosystem": {
    key: "partner-ecosystem",
    name: "Sania Partner Ecosystem",
    audience: "Partners",
    description: "A platform for approved partners across the seven partnership categories.",
    defaultStatus: "PLANNED",
    verticals: ["global-placements", "job-mitra"],
    route: "/platforms/partner-ecosystem",
    securityGate: "Partner authorization",
  },
};

export const platformStatusLabel: Record<PlatformStatus, string> = {
  IN_DEVELOPMENT: "In Development",
  PLANNED: "Planned",
  PILOT: "Pilot",
  LIVE: "Live",
  SUSPENDED: "Temporarily unavailable",
};
