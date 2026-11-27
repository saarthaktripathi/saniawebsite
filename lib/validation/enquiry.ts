import { z } from "zod";
import { FORMS_BY_KEY, type FieldDef, type FormDef } from "@/config/forms";
import { cleanText, emailSchema, nameSchema, phoneSchema } from "./common";

/**
 * Builds the Zod schema for a form from its definition in config/forms.ts. Used by the client
 * form (instant feedback) and the API route (authoritative validation).
 */

function todayIso(): string {
  // Compare dates in India Standard Time so "today" matches the user's expectation.
  return new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
}

function fieldSchema(f: FieldDef): z.ZodType<unknown> {
  const requiredMsg = `${f.label} is required.`;
  let s: z.ZodType<unknown>;
  switch (f.type) {
    case "number": {
      let n = z.coerce.number({ error: `${f.label} must be a number.` }).int(`${f.label} must be a whole number.`);
      if (f.min !== undefined) n = n.min(f.min, `${f.label} must be at least ${f.min}.`);
      if (f.max !== undefined) n = n.max(f.max, `${f.label} must be at most ${f.max}.`);
      s = n;
      break;
    }
    case "select":
      s = z.enum(f.options as [string, ...string[]], { error: `Please choose an option for ${f.label}.` });
      break;
    case "date":
      s = z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, `Please enter a valid date for ${f.label}.`)
        .refine((v) => !Number.isNaN(Date.parse(v)), `Please enter a valid date for ${f.label}.`)
        .refine((v) => !f.futureOnly || v >= todayIso(), `${f.label} cannot be in the past.`);
      break;
    case "url":
      s = z
        .string()
        .transform((v) => cleanText(v))
        .pipe(
          z
            .url({ protocol: /^https?$/, error: "Please enter a full web address starting with https://" })
            .max(f.maxLength ?? 300),
        );
      break;
    case "email":
      s = emailSchema;
      break;
    case "tel":
      s = phoneSchema;
      break;
    case "textarea":
    case "text": {
      const max = f.maxLength ?? (f.type === "textarea" ? 2000 : 200);
      s = z
        .string()
        .transform((v) => cleanText(v, f.type === "textarea"))
        .pipe(
          z
            .string()
            .min(f.required ? 2 : 0, f.required ? requiredMsg : undefined)
            .max(max, `${f.label} must be ${max} characters or fewer.`),
        );
      break;
    }
  }
  if (!f.required) {
    // Empty optional fields are dropped rather than stored as "".
    return z.preprocess((v) => (v === "" || v === null ? undefined : v), s.optional());
  }
  return z.preprocess((v) => (v === undefined || v === null ? "" : v), s.refine((v) => v !== "", requiredMsg));
}

export function detailsSchema(form: FormDef) {
  const shape: Record<string, z.ZodType<unknown>> = {};
  for (const f of form.fields) shape[f.name] = fieldSchema(f);
  let obj = z.object(shape).strict();
  if (form.key === "one-day-hiring") {
    obj = obj.refine(
      (d) => !d.assignmentEnd || !d.assignmentStart || String(d.assignmentEnd) >= String(d.assignmentStart),
      { message: "End date must be on or after the start date.", path: ["assignmentEnd"] },
    ) as unknown as typeof obj;
  }
  return obj;
}

export function enquirySchema(form: FormDef) {
  const orgField =
    form.organization === "required"
      ? z
          .string({ error: `${form.organizationLabel ?? "Organization"} is required.` })
          .transform((v) => cleanText(v))
          .pipe(z.string().min(2, `${form.organizationLabel ?? "Organization"} is required.`).max(160))
      : form.organization === "optional"
        ? z.preprocess((v) => (v === "" ? undefined : v), z.string().transform((v) => cleanText(v)).pipe(z.string().max(160)).optional())
        : z.undefined();

  return z.object({
    formKey: z.literal(form.key),
    fullName: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    organization: orgField,
    city: z
      .string()
      .transform((v) => cleanText(v))
      .pipe(z.string().min(2, "City is required.").max(80)),
    details: detailsSchema(form),
    /** Required acknowledgement of the privacy notice for responding to this enquiry. */
    noticeAcknowledged: z.literal(true, { error: "Please confirm you have read the privacy notice." }),
    /** Optional, unchecked by default, recorded independently (LG-07). */
    marketingOptIn: z.boolean().default(false),
    sourcePath: z.string().regex(/^\/[a-z0-9/-]*$/).max(200),
    utm: z
      .object({
        source: z.string().max(100).optional(),
        medium: z.string().max(100).optional(),
        campaign: z.string().max(100).optional(),
      })
      .strict()
      .optional(),
    /** Honeypot: must stay empty (bots fill every field). Checked by the API, never reported as a field error. */
    website_confirm: z.string().max(500).optional(),
  });
}

export type EnquiryInput = z.output<ReturnType<typeof enquirySchema>>;

export function schemaForFormKey(key: string) {
  const form = FORMS_BY_KEY[key];
  return form ? { form, schema: enquirySchema(form) } : null;
}

/** Flattens Zod issues into { fieldPath: message } for accessible inline errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
