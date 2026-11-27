import { describe, expect, it } from "vitest";
import { FORMS, FORMS_BY_KEY } from "@/config/forms";
import { DEPARTMENTS } from "@/config/departments";
import { enquirySchema, fieldErrors } from "@/lib/validation/enquiry";
import { normalizePhone, cleanText, normalizeOrgName } from "@/lib/validation/common";
import { privacyRequestSchema } from "@/lib/validation/privacy";

/** Category-specific field labels from workbook "Form-to-CRM QA". */
const WORKBOOK: Record<string, string[]> = {
  "talent-solutions": ["Job title / role", "Number of vacancies", "Monthly salary range", "Work location", "Expected joining date"],
  "payroll-solutions": ["Approximate workforce count", "Employment / workforce arrangement", "Operating state", "Expected start period"],
  "global-placements": ["Organization country", "Employer or agency type", "Areas of collaboration", "Relevant authorization details"],
  "job-mitra-franchise": ["Proposed hub location", "Premises availability", "Business experience", "Partnership objectives"],
  recruitment: ["Sourcing specialties", "Operating locations", "Agency authorization / experience"],
  technology: ["Technology capability", "Type of collaboration", "Website / portfolio"],
  general: ["Nature of enquiry", "Your message"],
};

const valid = () => ({
  formKey: "talent-solutions",
  fullName: "Asha Rao",
  email: "Asha@Example.com ",
  phone: "098765 43210",
  organization: "  Acme   Pvt Ltd ",
  city: "Bengaluru",
  details: { jobTitle: "Supervisor", vacancies: "3", salaryRange: "₹25,001 – ₹40,000", workLocation: "Bengaluru", joiningDate: "2099-01-15" },
  noticeAcknowledged: true,
  marketingOptIn: false,
  sourcePath: "/enquiry/talent-solutions",
});

describe("form definitions (Form-to-CRM QA)", () => {
  it("defines FORM-01 … FORM-14 with valid departments", () => {
    expect(FORMS.map((f) => f.id)).toEqual(Array.from({ length: 14 }, (_, i) => `FORM-${String(i + 1).padStart(2, "0")}`));
    for (const f of FORMS) expect(Object.hasOwn(DEPARTMENTS, f.department)).toBe(true);
  });

  it("uses the workbook's category-specific fields", () => {
    for (const [key, labels] of Object.entries(WORKBOOK)) {
      const got = FORMS_BY_KEY[key]!.fields.map((f) => f.label);
      for (const l of labels) expect(got).toContain(l);
    }
  });

  it("never collects identity documents, bank details or files", () => {
    const text = JSON.stringify(FORMS).toLowerCase();
    expect(text).not.toMatch(/"name":"(aadhaar|pan|bank|account|ifsc|passport|resume|cv|upload)/);
    expect(FORMS.flatMap((f) => f.fields).some((f) => (f.type as string) === "file")).toBe(false);
  });

  it("payroll routes to the restricted finance queue", () => {
    expect(FORMS_BY_KEY["payroll-solutions"]!.department).toBe("payroll-finance");
    expect(DEPARTMENTS["payroll-finance"].restricted).toBe(true);
  });

  it("partner forms carry the review-not-approval disclosure", () => {
    for (const f of FORMS.filter((x) => x.kind === "partner")) expect(f.disclosure).toMatch(/not .*approv/i);
  });
});

describe("enquiry validation", () => {
  const schema = enquirySchema(FORMS_BY_KEY["talent-solutions"]!);

  it("accepts and normalises a valid submission", () => {
    const r = schema.parse(valid());
    expect(r.email).toBe("asha@example.com");
    expect(r.phone).toBe("+919876543210");
    expect(r.organization).toBe("Acme Pvt Ltd");
    expect(r.details.vacancies).toBe(3);
    expect(r.marketingOptIn).toBe(false);
  });

  it("requires notice acknowledgement and keeps marketing optional (unchecked default)", () => {
    const { marketingOptIn: _m, ...noMarketing } = valid();
    expect(schema.parse(noMarketing).marketingOptIn).toBe(false);
    const r = schema.safeParse({ ...valid(), noticeAcknowledged: false });
    expect(r.success).toBe(false);
    expect(fieldErrors(r.error!).noticeAcknowledged).toBeDefined();
  });

  it("rejects invalid inputs with field-level messages", () => {
    const r = schema.safeParse({ ...valid(), email: "nope", phone: "123", details: { ...valid().details, vacancies: "0", salaryRange: "lots", joiningDate: "2001-01-01" } });
    expect(r.success).toBe(false);
    const f = fieldErrors(r.error!);
    expect(Object.keys(f)).toEqual(expect.arrayContaining(["email", "phone", "details.vacancies", "details.salaryRange", "details.joiningDate"]));
  });

  it("rejects unexpected fields (strict details) and unknown option values", () => {
    expect(schema.safeParse({ ...valid(), details: { ...valid().details, aadhaar: "1234" } }).success).toBe(false);
  });

  it("strips control characters", () => {
    expect(cleanText("a\u0000b\u0007  c")).toBe("a b c");
    expect(normalizeOrgName("ACME Pvt. Ltd.")).toBe("acme");
  });

  it("normalises Indian and international phone numbers", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("+919876543210");
    expect(normalizePhone("9876543210")).toBe("+919876543210");
    expect(normalizePhone("+44 20 7946 0000")).toBe("+442079460000");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("5876543210")).toBeNull();
  });

  it("validates one-day hiring date ranges", () => {
    const s = enquirySchema(FORMS_BY_KEY["one-day-hiring"]!);
    const base = { ...valid(), formKey: "one-day-hiring", sourcePath: "/enquiry/one-day-hiring", details: { workforceRole: "Loader", headcount: "10", assignmentStart: "2099-02-10", assignmentEnd: "2099-02-01", shift: "9-6", workLocation: "Pune" } };
    const r = s.safeParse(base);
    expect(r.success).toBe(false);
    expect(fieldErrors(r.error!)["details.assignmentEnd"]).toMatch(/on or after/);
  });

  it("privacy requests require a declaration", () => {
    const r = privacyRequestSchema.safeParse({ type: "ACCESS", fullName: "Asha Rao", email: "a@b.co", details: "Please share my data.", declaration: false });
    expect(r.success).toBe(false);
  });
});
