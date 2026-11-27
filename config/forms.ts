import type { DepartmentKey } from "./departments";
import type { PartnerKey, VerticalKey } from "@/content/types";
import { INDIAN_STATES } from "./geo";

/**
 * The 14 enquiry workflows from workbook "Form-to-CRM QA" (FORM-01 … FORM-14).
 * Category-specific fields match the workbook exactly; shared fields are the approved contact
 * set. Field definitions drive BOTH the client form and the server-side Zod schema
 * (lib/validation/enquiry.ts), so client and server validation cannot drift.
 *
 * Sensitive identity documents, bank details and resumes are never collected here (DEV-043).
 */

export type FieldType = "text" | "email" | "tel" | "textarea" | "select" | "number" | "date" | "url";

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  help?: string;
  placeholder?: string;
  options?: readonly string[];
  min?: number;
  max?: number;
  maxLength?: number;
  autoComplete?: string;
  /** Dates must not be in the past. */
  futureOnly?: boolean;
}

export type FormKind = "service" | "partner" | "general";
export type NoticeKey = "corporate" | "candidates" | "partners" | "students" | "workforce";

export interface FormDef {
  id: string;
  key: string;
  kind: FormKind;
  path: string;
  title: string;
  intro: string;
  department: DepartmentKey;
  vertical?: VerticalKey;
  partnerKey?: PartnerKey;
  organization: "required" | "optional" | "hidden";
  organizationLabel?: string;
  emailLabel: string;
  notice: NoticeKey;
  fields: FieldDef[];
  /** Plain statement shown above the submit button. */
  disclosure?: string;
  submitLabel: string;
}

const WORKFORCE_BANDS = ["1–10", "11–50", "51–200", "201–500", "501–1,000", "More than 1,000"] as const;

const SALARY_BANDS = [
  "Up to ₹15,000",
  "₹15,001 – ₹25,000",
  "₹25,001 – ₹40,000",
  "₹40,001 – ₹75,000",
  "₹75,001 – ₹1,50,000",
  "Above ₹1,50,000",
  "Prefer to discuss",
] as const;

const PARTNER_REVIEW_DISCLOSURE =
  "Submitting this form starts a review. It is not an application approval, agreement or commitment by either party. Any partnership is subject to due diligence and a written agreement.";

export const FORMS: FormDef[] = [
  {
    id: "FORM-01",
    key: "talent-solutions",
    kind: "service",
    path: "/enquiry/talent-solutions",
    title: "Hiring requirement",
    intro: "Tell the Talent Solutions team about the role you need to fill. A team member reviews every requirement before contacting you.",
    department: "recruitment",
    vertical: "talent-solutions",
    organization: "required",
    emailLabel: "Business email",
    notice: "corporate",
    submitLabel: "Submit hiring requirement",
    fields: [
      { name: "jobTitle", label: "Job title / role", type: "text", required: true, maxLength: 120 },
      { name: "vacancies", label: "Number of vacancies", type: "number", required: true, min: 1, max: 10000 },
      { name: "salaryRange", label: "Monthly salary range", type: "select", required: true, options: SALARY_BANDS },
      { name: "workLocation", label: "Work location", type: "text", required: true, maxLength: 120, placeholder: "City, State" },
      { name: "joiningDate", label: "Expected joining date", type: "date", required: true, futureOnly: true },
    ],
  },
  {
    id: "FORM-02",
    key: "one-day-hiring",
    kind: "service",
    path: "/enquiry/one-day-hiring",
    title: "Flexible workforce requirement",
    intro: "Share the role, headcount and dates you need covered. Availability in your location is confirmed by the deployment team before any commitment.",
    department: "deployment-operations",
    vertical: "one-day-hiring",
    organization: "required",
    emailLabel: "Business email",
    notice: "corporate",
    submitLabel: "Submit workforce requirement",
    fields: [
      { name: "workforceRole", label: "Workforce role", type: "text", required: true, maxLength: 120 },
      { name: "headcount", label: "Required headcount", type: "number", required: true, min: 1, max: 5000 },
      { name: "assignmentStart", label: "Assignment start date", type: "date", required: true, futureOnly: true },
      { name: "assignmentEnd", label: "Assignment end date (if more than one day)", type: "date", required: false, futureOnly: true },
      { name: "shift", label: "Reporting time / shift", type: "text", required: true, maxLength: 80, placeholder: "e.g. 9:00 am – 6:00 pm" },
      { name: "workLocation", label: "Work location", type: "text", required: true, maxLength: 120, placeholder: "City, State" },
    ],
  },
  {
    id: "FORM-03",
    key: "payroll-solutions",
    kind: "service",
    path: "/enquiry/payroll-solutions",
    title: "Payroll consultation",
    intro: "Request a consultation with the Payroll Solutions team. Please do not include employee salary, bank or identity details in this form.",
    department: "payroll-finance",
    vertical: "payroll-solutions",
    organization: "required",
    emailLabel: "Business email",
    notice: "corporate",
    submitLabel: "Request consultation",
    fields: [
      { name: "workforceCount", label: "Approximate workforce count", type: "select", required: true, options: WORKFORCE_BANDS },
      {
        name: "arrangement",
        label: "Employment / workforce arrangement",
        type: "select",
        required: true,
        options: ["Employees on our own rolls", "Contract or outsourced workforce", "A mix of both", "Not sure — need guidance"],
      },
      { name: "operatingState", label: "Operating state", type: "select", required: true, options: INDIAN_STATES },
      {
        name: "startPeriod",
        label: "Expected start period",
        type: "select",
        required: true,
        options: ["Within 1 month", "1–3 months", "3–6 months", "Exploring options"],
      },
    ],
  },
  {
    id: "FORM-04",
    key: "global-placements",
    kind: "service",
    path: "/enquiry/global-placements",
    title: "International business enquiry",
    intro: "For international employers and authorized partners. Sania Global Placements is a partnership initiative in development; regulated overseas recruitment is undertaken only where the required authorization is held and verified.",
    department: "international-partnerships",
    vertical: "global-placements",
    organization: "required",
    emailLabel: "Business email",
    notice: "partners",
    submitLabel: "Send enquiry",
    disclosure: "This enquiry does not create a recruitment mandate or any commitment to deploy candidates overseas.",
    fields: [
      { name: "orgCountry", label: "Organization country", type: "text", required: true, maxLength: 80 },
      {
        name: "orgType",
        label: "Employer or agency type",
        type: "select",
        required: true,
        options: ["Direct employer", "Licensed recruitment agency", "Government or public body", "Other"],
      },
      { name: "collaborationAreas", label: "Areas of collaboration", type: "textarea", required: true, maxLength: 1500 },
      {
        name: "authorizationDetails",
        label: "Relevant authorization details",
        type: "textarea",
        required: false,
        maxLength: 1000,
        help: "Licences or registrations relevant to your recruitment activity, if applicable. Do not upload documents here.",
      },
    ],
  },
  {
    id: "FORM-05",
    key: "educational-institutions",
    kind: "partner",
    path: "/enquiry/partners/educational-institutions",
    title: "Educational institution partnership",
    intro: "For colleges, universities and institutions exploring campus programs, internships or placement collaboration.",
    department: "institutional-partnerships",
    vertical: "educational-services",
    partnerKey: "educational-institutions",
    organization: "hidden",
    emailLabel: "Official email",
    notice: "partners",
    submitLabel: "Submit partnership enquiry",
    disclosure: PARTNER_REVIEW_DISCLOSURE,
    fields: [
      { name: "institutionName", label: "Institution name", type: "text", required: true, maxLength: 160 },
      {
        name: "institutionType",
        label: "Institution type",
        type: "select",
        required: true,
        options: ["University", "Degree college", "Polytechnic / diploma institute", "Industrial Training Institute (ITI)", "Senior secondary school", "Other"],
      },
      { name: "institutionLocation", label: "Location", type: "text", required: true, maxLength: 120, placeholder: "City, State" },
      { name: "collaborationObjective", label: "Collaboration objective", type: "textarea", required: true, maxLength: 1500 },
    ],
  },
  {
    id: "FORM-06",
    key: "training-institutes",
    kind: "partner",
    path: "/enquiry/partners/training-institutes",
    title: "Training partnership",
    intro: "For training providers interested in delivering programs that connect skilling with employment pathways.",
    department: "training-partnerships",
    vertical: "skill-academy",
    partnerKey: "training-institutes",
    organization: "required",
    organizationLabel: "Training institute name",
    emailLabel: "Official email",
    notice: "partners",
    submitLabel: "Submit partnership enquiry",
    disclosure: PARTNER_REVIEW_DISCLOSURE,
    fields: [
      { name: "trainingSpecialties", label: "Training specialties", type: "textarea", required: true, maxLength: 1000 },
      { name: "instituteLocation", label: "Location", type: "text", required: true, maxLength: 120, placeholder: "City, State" },
      {
        name: "credentials",
        label: "Credentials / accreditation",
        type: "textarea",
        required: true,
        maxLength: 1000,
        help: "Describe affiliations or accreditations you hold. They will be verified before any partnership.",
      },
      { name: "programOverview", label: "Program overview", type: "textarea", required: true, maxLength: 1500 },
    ],
  },
  {
    id: "FORM-07",
    key: "job-mitra-franchise",
    kind: "partner",
    path: "/enquiry/partners/job-mitra-franchise",
    title: "Job Mitra franchise interest",
    intro: "Register interest in operating a Sania Job Mitra employment assistance hub. The franchise network is in development.",
    department: "franchise-development",
    vertical: "job-mitra",
    partnerKey: "job-mitra-franchise",
    organization: "optional",
    organizationLabel: "Business name (if any)",
    emailLabel: "Email",
    notice: "partners",
    submitLabel: "Register franchise interest",
    disclosure:
      "Registering interest is not a franchise application approval, an offer of a franchise or a commitment by Sania. Do not make any payment to anyone on the basis of this enquiry.",
    fields: [
      { name: "hubLocation", label: "Proposed hub location", type: "text", required: true, maxLength: 120, placeholder: "Town / City, State" },
      {
        name: "premises",
        label: "Premises availability",
        type: "select",
        required: true,
        options: ["Owned premises available", "Rented premises available", "Premises not yet identified"],
      },
      { name: "businessExperience", label: "Business experience", type: "textarea", required: true, maxLength: 1500 },
      { name: "partnershipObjectives", label: "Partnership objectives", type: "textarea", required: true, maxLength: 1500 },
    ],
  },
  {
    id: "FORM-08",
    key: "corporate",
    kind: "partner",
    path: "/enquiry/partners/corporate",
    title: "Corporate partnership",
    intro: "For organizations exploring a strategic, multi-service or long-term collaboration with Sania Job Bowl.",
    department: "corporate-partnerships",
    partnerKey: "corporate",
    organization: "required",
    emailLabel: "Business email",
    notice: "partners",
    submitLabel: "Submit partnership enquiry",
    disclosure: PARTNER_REVIEW_DISCLOSURE,
    fields: [
      { name: "collaborationAreas", label: "Areas of collaboration", type: "textarea", required: true, maxLength: 1500 },
      { name: "industry", label: "Industry", type: "text", required: true, maxLength: 120 },
      { name: "primaryLocation", label: "Primary location", type: "text", required: true, maxLength: 120, placeholder: "City, State" },
      { name: "scale", label: "Approximate scale (workforce size)", type: "select", required: true, options: WORKFORCE_BANDS },
    ],
  },
  {
    id: "FORM-09",
    key: "recruitment",
    kind: "partner",
    path: "/enquiry/partners/recruitment",
    title: "Recruitment partnership",
    intro: "For recruitment and sourcing agencies interested in collaborating on candidate sourcing.",
    department: "recruitment-partnerships",
    partnerKey: "recruitment",
    organization: "required",
    organizationLabel: "Agency name",
    emailLabel: "Business email",
    notice: "partners",
    submitLabel: "Submit partnership enquiry",
    disclosure: PARTNER_REVIEW_DISCLOSURE,
    fields: [
      { name: "sourcingSpecialties", label: "Sourcing specialties", type: "textarea", required: true, maxLength: 1000 },
      { name: "operatingLocations", label: "Operating locations", type: "text", required: true, maxLength: 200 },
      { name: "authorizationExperience", label: "Agency authorization / experience", type: "textarea", required: true, maxLength: 1500 },
    ],
  },
  {
    id: "FORM-10",
    key: "technology",
    kind: "partner",
    path: "/enquiry/partners/technology",
    title: "Technology partnership",
    intro: "For technology providers whose products or services could support hiring, skilling, payroll or partner operations.",
    department: "technology-partnerships",
    partnerKey: "technology",
    organization: "required",
    emailLabel: "Business email",
    notice: "partners",
    submitLabel: "Submit partnership enquiry",
    disclosure: PARTNER_REVIEW_DISCLOSURE,
    fields: [
      { name: "technologyCapability", label: "Technology capability", type: "textarea", required: true, maxLength: 1500 },
      {
        name: "collaborationType",
        label: "Type of collaboration",
        type: "select",
        required: true,
        options: ["Product integration", "Product or platform partnership", "Implementation or services", "Other"],
      },
      { name: "website", label: "Website / portfolio", type: "url", required: true, maxLength: 300, placeholder: "https://" },
    ],
  },
  {
    id: "FORM-11",
    key: "international",
    kind: "partner",
    path: "/enquiry/partners/international",
    title: "International partnership",
    intro: "For organizations outside India exploring partnership with Sania. All international partnerships are subject to authorization and due diligence.",
    department: "international-partnerships",
    partnerKey: "international",
    organization: "required",
    emailLabel: "Business email",
    notice: "partners",
    submitLabel: "Submit partnership enquiry",
    disclosure: PARTNER_REVIEW_DISCLOSURE,
    fields: [
      { name: "country", label: "Country", type: "text", required: true, maxLength: 80 },
      {
        name: "partnershipCategory",
        label: "Partnership category",
        type: "select",
        required: true,
        options: ["Employer partnership", "Recruitment agency collaboration", "Education or training collaboration", "Other"],
      },
      { name: "licenseDetails", label: "License / authorization (where applicable)", type: "textarea", required: false, maxLength: 1000 },
      { name: "proposedCooperation", label: "Proposed cooperation", type: "textarea", required: true, maxLength: 1500 },
    ],
  },
  {
    id: "FORM-12",
    key: "general",
    kind: "general",
    path: "/enquiry/general",
    title: "General business enquiry",
    intro: "Not sure which team to contact? Send a general enquiry and it will be directed to the right team.",
    department: "general-enquiries",
    organization: "optional",
    emailLabel: "Email",
    notice: "corporate",
    submitLabel: "Send enquiry",
    fields: [
      {
        name: "natureOfEnquiry",
        label: "Nature of enquiry",
        type: "select",
        required: true,
        options: ["Services for my organization", "Partnership", "Media or communications", "Feedback", "Other"],
      },
      { name: "message", label: "Your message", type: "textarea", required: true, maxLength: 3000 },
    ],
  },
  {
    id: "FORM-13",
    key: "support",
    kind: "general",
    path: "/enquiry/support",
    title: "Service support request",
    intro: "For existing clients, candidates and partners who need help with a service. Never share passwords or one-time codes.",
    department: "customer-support",
    organization: "optional",
    emailLabel: "Email",
    notice: "corporate",
    submitLabel: "Submit support request",
    fields: [
      {
        name: "existingReference",
        label: "Existing reference (if available)",
        type: "text",
        required: false,
        maxLength: 40,
        placeholder: "e.g. SJB-TS-2026-ABC123",
      },
      {
        name: "concernType",
        label: "Type of concern",
        type: "select",
        required: true,
        options: [
          "Service delivery issue",
          "Billing or invoice query",
          "Deployment or attendance issue",
          "Complaint",
          "Website or technical issue",
          "Security vulnerability report",
          "Other",
        ],
      },
      { name: "issueDescription", label: "Describe the issue", type: "textarea", required: true, maxLength: 3000 },
    ],
  },
  {
    id: "FORM-14",
    key: "careers",
    kind: "general",
    path: "/enquiry/careers",
    title: "Careers enquiry",
    intro: "Interested in working at Sania Job Bowl? Share a short introduction. Please do not send identity documents, bank details or other sensitive information.",
    department: "careers-hr",
    organization: "hidden",
    emailLabel: "Email",
    notice: "candidates",
    submitLabel: "Send careers enquiry",
    fields: [
      { name: "interestedRole", label: "Interested role", type: "text", required: true, maxLength: 120 },
      {
        name: "relevantExperience",
        label: "Relevant experience",
        type: "select",
        required: true,
        options: ["Fresher", "Less than 2 years", "2–5 years", "5–10 years", "More than 10 years"],
      },
      { name: "message", label: "Message", type: "textarea", required: true, maxLength: 2000 },
    ],
  },
];

export const FORMS_BY_KEY: Record<string, FormDef> = Object.fromEntries(FORMS.map((f) => [f.key, f]));

export function formForPath(path: string): FormDef | undefined {
  return FORMS.find((f) => f.path === path);
}

/** Short codes used in public reference numbers (SJB-<code>-<year>-<random>). */
export const FORM_REFERENCE_CODES: Record<string, string> = {
  "talent-solutions": "TS",
  "one-day-hiring": "OD",
  "payroll-solutions": "PY",
  "global-placements": "GP",
  "educational-institutions": "ED",
  "training-institutes": "SA",
  "job-mitra-franchise": "JM",
  corporate: "CP",
  recruitment: "RP",
  technology: "TP",
  international: "IP",
  general: "GE",
  support: "SR",
  careers: "CR",
};
