import "server-only";
import { createHmac } from "node:crypto";
import { FORM_REFERENCE_CODES } from "@/config/forms";
import { env } from "@/lib/env";
import { randomCode, safeEqual } from "@/lib/security/crypto";

export const REFERENCE_PATTERN = /^SJB-[A-Z]{2}-\d{4}-[0-9A-HJKMNP-TV-Z]{6}$/;
export const PRIVACY_REFERENCE_PATTERN = /^SJB-PR-\d{4}-[0-9A-HJKMNP-TV-Z]{6}$/;

/** e.g. SJB-TS-2026-7K3QX9. Generated inside the persisting transaction (V3-060). */
export function newEnquiryReference(formKey: string, now = new Date()): string {
  const code = FORM_REFERENCE_CODES[formKey] ?? "GE";
  return `SJB-${code}-${now.getUTCFullYear()}-${randomCode(6)}`;
}

export function newPrivacyReference(now = new Date()): string {
  return `SJB-PR-${now.getUTCFullYear()}-${randomCode(6)}`;
}

/**
 * Token proving a confirmation link came from a real submission, so /enquiry/confirmation
 * cannot be used to enumerate references.
 */
export function confirmationToken(reference: string): string {
  return createHmac("sha256", env().BETTER_AUTH_SECRET).update(`confirm:${reference}`).digest("base64url").slice(0, 22);
}

export function verifyConfirmationToken(reference: string, token: string): boolean {
  return safeEqual(confirmationToken(reference), token);
}
