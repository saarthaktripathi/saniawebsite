import { z } from "zod";

/** Removes control characters (except newlines/tabs in multi-line text) and trims. */
export function cleanText(value: string, multiline = false): string {
  const stripped = multiline
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    : value.replace(/[\u0000-\u001F\u007F]/g, " ");
  return stripped.normalize("NFC").replace(multiline ? /[ \t]+/g : /\s+/g, " ").trim();
}

export const nameSchema = z
  .string()
  .transform((v) => cleanText(v))
  .pipe(
    z
      .string()
      .min(2, "Please enter your full name.")
      .max(120, "Name must be 120 characters or fewer.")
      .regex(/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u, "Please use letters, spaces, dots, apostrophes or hyphens only."),
  );

export const emailSchema = z
  .string()
  .transform((v) => cleanText(v).toLowerCase())
  .pipe(z.email("Please enter a valid email address.").max(254));

/**
 * Accepts Indian mobile/landline numbers (with or without +91/0) and international numbers in
 * +<country><number> form. Returns an E.164-style string.
 */
export function normalizePhone(raw: string): string | null {
  const v = raw.replace(/[\s().-]/g, "");
  if (/^\+[1-9]\d{7,14}$/.test(v)) return v;
  const digits = v.replace(/^(\+?91|0)/, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  return null;
}

export const phoneSchema = z
  .string()
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Please enter a valid phone number, e.g. 98765 43210 or +44 20 7946 0000." });
      return z.NEVER;
    }
    return n;
  });

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function normalizeOrgName(value: string): string {
  return cleanText(value)
    .toLowerCase()
    .replace(/\b(pvt|private|ltd|limited|llp|inc|co)\b\.?/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
