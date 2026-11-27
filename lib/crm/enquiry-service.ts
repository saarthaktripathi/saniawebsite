import "server-only";
import { FORMS_BY_KEY } from "@/config/forms";
import { NOTICE_VERSIONS } from "@/content/legal";
import { db } from "@/lib/database/client";
import { Prisma, type OrganizationType } from "@/lib/generated/prisma/client";
import { logger } from "@/lib/logging/logger";
import { sha256Hex } from "@/lib/security/crypto";
import { isUniqueViolation, storeIdempotency } from "@/lib/security/idempotency";
import { normalizeOrgName } from "@/lib/validation/common";
import type { EnquiryInput } from "@/lib/validation/enquiry";
import { getBusinessHours } from "@/lib/settings";
import { addBusinessHours } from "./business-hours";
import { confirmationToken, newEnquiryReference } from "./reference";
import { resolveRouting } from "./routing";
import { enqueueEnquiryNotifications } from "@/lib/notifications/enqueue";

const ORG_TYPE_BY_FORM: Record<string, OrganizationType> = {
  "talent-solutions": "EMPLOYER",
  "one-day-hiring": "EMPLOYER",
  "payroll-solutions": "EMPLOYER",
  "global-placements": "INTERNATIONAL_ORGANIZATION",
  "educational-institutions": "EDUCATIONAL_INSTITUTION",
  "training-institutes": "TRAINING_PROVIDER",
  "job-mitra-franchise": "FRANCHISE_APPLICANT",
  corporate: "EMPLOYER",
  recruitment: "RECRUITMENT_AGENCY",
  technology: "TECHNOLOGY_PROVIDER",
  international: "INTERNATIONAL_ORGANIZATION",
};

const DUPLICATE_WINDOW_DAYS = 7;

export interface SubmitResult {
  reference: string;
  token: string;
  formKey: string;
}

export interface SubmitContext {
  idempotencyKey: string;
  requestHash: string;
}

/** Thrown when persistence fails; the API maps it to 503 and never returns a reference. */
export class PersistenceError extends Error {
  constructor(cause: unknown) {
    super("Enquiry could not be stored", { cause });
    this.name = "PersistenceError";
  }
}

/** Raised when a concurrent request with the same idempotency key won the race. */
export class IdempotencyRaceError extends Error {}

function contentHash(input: EnquiryInput): string {
  const stable = JSON.stringify(Object.keys(input.details).sort().map((k) => [k, (input.details as Record<string, unknown>)[k]]));
  return sha256Hex(`${input.email}|${input.formKey}|${stable.toLowerCase()}`);
}

/**
 * Persists an enquiry and everything that must exist with it — contact, organization, consent
 * ledger rows, partnership application, activity, notification outbox rows and the idempotency
 * record — in ONE transaction. A reference is only returned after commit, so a database failure
 * can never produce a "success" with a fabricated reference (DEV-038, V3-059, QA-015).
 */
export async function submitEnquiry(input: EnquiryInput, ctx: SubmitContext): Promise<SubmitResult> {
  const form = FORMS_BY_KEY[input.formKey];
  if (!form) throw new Error(`Unknown form ${input.formKey}`);
  const hash = contentHash(input);
  const now = new Date();

  for (let attempt = 0; attempt < 3; attempt++) {
    const reference = newEnquiryReference(form.key, now);
    try {
      const result = await db.$transaction(
        async (tx) => {
          const routing = await resolveRouting(tx, form.department);

          const duplicate = await tx.enquiry.findFirst({
            where: { contentHash: hash, submittedAt: { gte: new Date(now.getTime() - DUPLICATE_WINDOW_DAYS * 86_400_000) } },
            select: { id: true },
            orderBy: { submittedAt: "asc" },
          });

          // Contacts are reused only on exact email + name match; organizations are never
          // auto-linked to existing records (prevents injecting data into another account) —
          // possible matches are surfaced for controlled duplicate review instead (V3-063).
          const existingContact = await tx.contact.findFirst({
            where: { email: input.email, fullName: input.fullName, erasedAt: null },
            select: { id: true, phone: true },
          });
          const orgName = form.key === "educational-institutions" ? String(input.details.institutionName ?? "") : input.organization;
          const organization = orgName
            ? await tx.organization.create({
                data: {
                  name: orgName,
                  normalizedName: normalizeOrgName(orgName),
                  type: ORG_TYPE_BY_FORM[form.key] ?? "OTHER",
                  country: typeof input.details.orgCountry === "string" ? input.details.orgCountry : typeof input.details.country === "string" ? input.details.country : null,
                  website: typeof input.details.website === "string" ? input.details.website : null,
                },
                select: { id: true },
              })
            : null;
          const contact =
            existingContact ??
            (await tx.contact.create({
              data: { fullName: input.fullName, email: input.email, phone: input.phone, organizationId: organization?.id },
              select: { id: true, phone: true },
            }));

          const slaHours = routing.slaHours;
          const enquiry = await tx.enquiry.create({
            data: {
              reference,
              categoryKey: form.key,
              departmentKey: routing.departmentKey,
              routingState: routing.routingState,
              restricted: routing.restricted,
              contactId: contact.id,
              organizationId: organization?.id,
              verticalKey: form.vertical ?? null,
              city: input.city,
              details: { ...input.details, phone: input.phone } as Prisma.InputJsonValue,
              sourcePath: input.sourcePath,
              utm: input.utm ? (input.utm as Prisma.InputJsonValue) : Prisma.DbNull,
              contentHash: hash,
              possibleDuplicateOfId: duplicate?.id ?? null,
              submittedAt: now,
              firstResponseDueAt: slaHours ? addBusinessHours(now, slaHours, await getBusinessHours(tx)) : null,
            },
            select: { id: true },
          });

          const noticeVersion = NOTICE_VERSIONS[form.notice];
          await tx.consentRecord.createMany({
            data: [
              {
                contactId: contact.id,
                enquiryId: enquiry.id,
                purpose: "ENQUIRY_RESPONSE",
                granted: true,
                noticeKey: form.notice,
                noticeVersion,
                source: `form:${form.path}`,
              },
              {
                contactId: contact.id,
                enquiryId: enquiry.id,
                purpose: "MARKETING",
                granted: input.marketingOptIn,
                noticeKey: form.notice,
                noticeVersion,
                source: `form:${form.path}`,
              },
            ],
          });

          if (form.kind === "partner" && form.partnerKey) {
            await tx.partnershipApplication.create({ data: { enquiryId: enquiry.id, partnerKey: form.partnerKey, status: "SUBMITTED" } });
          }

          await tx.enquiryActivity.createMany({
            data: [
              { enquiryId: enquiry.id, type: "created", data: { formId: form.id, source: input.sourcePath } },
              {
                enquiryId: enquiry.id,
                type: routing.routingState === "ROUTED" ? "routed" : "fallback_queue",
                data: { department: routing.departmentKey, reason: routing.reason },
              },
              ...(duplicate ? [{ enquiryId: enquiry.id, type: "possible_duplicate", data: { of: duplicate.id } }] : []),
            ],
          });

          await enqueueEnquiryNotifications(tx, {
            enquiryId: enquiry.id,
            reference,
            formTitle: form.title,
            departmentKey: routing.departmentKey,
            ownerIds: routing.ownerIds,
            fallback: routing.routingState === "FALLBACK",
            recipientEmail: input.email,
            recipientName: input.fullName,
          });

          const response = { reference, token: confirmationToken(reference), formKey: form.key };
          await storeIdempotency(tx, "enquiry", ctx.idempotencyKey, ctx.requestHash, 201, response);
          return response;
        },
        { isolationLevel: "ReadCommitted", timeout: 15_000 },
      );
      logger.info("enquiry.created", { reference: result.reference, formKey: form.key });
      return result;
    } catch (err) {
      if (isUniqueViolation(err)) {
        const target = String((err as Prisma.PrismaClientKnownRequestError).meta?.target ?? "");
        if (target.includes("reference")) continue; // astronomically rare collision: retry
        if (target.includes("key") || target.includes("idempotency")) throw new IdempotencyRaceError();
      }
      logger.error("enquiry.persist_failed", { formKey: form.key, err });
      throw new PersistenceError(err);
    }
  }
  throw new PersistenceError(new Error("reference collision retries exhausted"));
}
