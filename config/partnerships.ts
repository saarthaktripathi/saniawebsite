import type { PartnerKey, VerticalKey } from "@/content/types";
import type { DepartmentKey } from "./departments";

export interface PartnershipMeta {
  key: PartnerKey;
  name: string;
  shortName: string;
  summary: string;
  formHref: string;
  department: DepartmentKey;
  vertical?: VerticalKey;
}

export const PARTNERSHIP_ORDER: PartnerKey[] = [
  "corporate",
  "educational-institutions",
  "training-institutes",
  "job-mitra-franchise",
  "recruitment",
  "technology",
  "international",
];

export const partnershipsMeta: Record<PartnerKey, PartnershipMeta> = {
  corporate: {
    key: "corporate",
    name: "Corporate Partnerships",
    shortName: "Corporate",
    summary: "Strategic and multi-service collaboration with organizations that need connected workforce support.",
    formHref: "/enquiry/partners/corporate",
    department: "corporate-partnerships",
  },
  "educational-institutions": {
    key: "educational-institutions",
    name: "Educational Institutions",
    shortName: "Educational Institutions",
    summary: "Campus programs, internships and placement collaboration with colleges and universities.",
    formHref: "/enquiry/partners/educational-institutions",
    department: "institutional-partnerships",
    vertical: "educational-services",
  },
  "training-institutes": {
    key: "training-institutes",
    name: "Training Institutes",
    shortName: "Training Institutes",
    summary: "Training providers delivering programs that connect skilling with employment pathways.",
    formHref: "/enquiry/partners/training-institutes",
    department: "training-partnerships",
    vertical: "skill-academy",
  },
  "job-mitra-franchise": {
    key: "job-mitra-franchise",
    name: "Job Mitra Franchise",
    shortName: "Job Mitra Franchise",
    summary: "Local entrepreneurs interested in operating an employment assistance hub.",
    formHref: "/enquiry/partners/job-mitra-franchise",
    department: "franchise-development",
    vertical: "job-mitra",
  },
  recruitment: {
    key: "recruitment",
    name: "Recruitment Partners",
    shortName: "Recruitment Partners",
    summary: "Recruitment and sourcing agencies collaborating on candidate sourcing.",
    formHref: "/enquiry/partners/recruitment",
    department: "recruitment-partnerships",
    vertical: "talent-solutions",
  },
  technology: {
    key: "technology",
    name: "Technology Partners",
    shortName: "Technology Partners",
    summary: "Technology providers supporting hiring, skilling, payroll and partner operations.",
    formHref: "/enquiry/partners/technology",
    department: "technology-partnerships",
  },
  international: {
    key: "international",
    name: "International Partners",
    shortName: "International Partners",
    summary: "Organizations outside India exploring authorized cross-border collaboration.",
    formHref: "/enquiry/partners/international",
    department: "international-partnerships",
    vertical: "global-placements",
  },
};
