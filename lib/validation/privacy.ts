import { z } from "zod";
import { cleanText, emailSchema, nameSchema } from "./common";

export const PRIVACY_REQUEST_TYPES = {
  ACCESS: "Access a summary of my personal data",
  CORRECTION: "Correct or update my personal data",
  ERASURE: "Erase my personal data",
  CONSENT_WITHDRAWAL: "Withdraw consent",
  NOMINATION: "Nominate another person to exercise my rights",
  GRIEVANCE: "Raise a grievance",
  OTHER: "Other privacy question",
} as const;

export type PrivacyRequestTypeKey = keyof typeof PRIVACY_REQUEST_TYPES;

export const privacyRequestSchema = z.object({
  type: z.enum(Object.keys(PRIVACY_REQUEST_TYPES) as [PrivacyRequestTypeKey, ...PrivacyRequestTypeKey[]], { error: "Please choose a request type." }),
  fullName: nameSchema,
  email: emailSchema,
  phone: z.preprocess((v) => (v === "" ? undefined : v), z.string().max(20).optional()),
  existingReference: z.preprocess((v) => (v === "" ? undefined : v), z.string().max(40).optional()),
  details: z
    .string()
    .transform((v) => cleanText(v, true))
    .pipe(z.string().min(10, "Please describe your request (at least 10 characters).").max(3000)),
  declaration: z.literal(true, { error: "Please confirm the request relates to your own personal data or that you are authorized." }),
  website_confirm: z.string().max(500).optional(),
});

export type PrivacyRequestInput = z.output<typeof privacyRequestSchema>;

export const preferencesSchema = z.object({
  email: emailSchema,
  action: z.literal("withdraw_marketing"),
  website_confirm: z.string().max(500).optional(),
});
