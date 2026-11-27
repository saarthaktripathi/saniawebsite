/**
 * CRM queues. Source: workbook "Vertical Connections" (Queue column) plus partnership, support,
 * careers and privacy queues implied by "Form-to-CRM QA" and "Legal & Consent".
 *
 * Owners are NOT configured here: primary/backup owners are assigned in the admin console
 * (Department table) once named by the business (workbook V3-002 / DEV-046). Until then every
 * enquiry lands in its queue flagged as unowned and is surfaced in the monitored fallback queue.
 */
export const DEPARTMENTS = {
  recruitment: { name: "Recruitment", restricted: false },
  "deployment-operations": { name: "Deployment Operations", restricted: false },
  "payroll-finance": { name: "Payroll and Finance", restricted: true },
  "international-partnerships": { name: "International Partnerships", restricted: false },
  "institutional-partnerships": { name: "Institutional Partnerships", restricted: false },
  "training-partnerships": { name: "Training Partnerships", restricted: false },
  "franchise-development": { name: "Franchise Development", restricted: false },
  "corporate-partnerships": { name: "Corporate Partnerships", restricted: false },
  "recruitment-partnerships": { name: "Recruitment Partnerships", restricted: false },
  "technology-partnerships": { name: "Technology Partnerships", restricted: false },
  "general-enquiries": { name: "General Enquiries", restricted: false },
  "customer-support": { name: "Customer Support", restricted: false },
  "careers-hr": { name: "Careers (HR)", restricted: false },
  "privacy-grievance": { name: "Privacy and Grievance", restricted: true },
  "operations-triage": { name: "Operations Triage (fallback queue)", restricted: false },
} as const;

export type DepartmentKey = keyof typeof DEPARTMENTS;

export const FALLBACK_DEPARTMENT: DepartmentKey = "operations-triage";

/** Queues whose records require an explicit restricted-data permission to view. */
export const RESTRICTED_DEPARTMENTS: DepartmentKey[] = (Object.keys(DEPARTMENTS) as DepartmentKey[]).filter(
  (k) => DEPARTMENTS[k].restricted,
);
