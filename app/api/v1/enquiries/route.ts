import { NextResponse } from "next/server";
import { apiError, apiJson, readJson } from "@/lib/api/http";
import { IdempotencyRaceError, PersistenceError, submitEnquiry } from "@/lib/crm/enquiry-service";
import { logger } from "@/lib/logging/logger";
import { hashIdentifier } from "@/lib/security/crypto";
import { IDEMPOTENCY_KEY_PATTERN, lookupIdempotency, requestHash } from "@/lib/security/idempotency";
import { rateLimit } from "@/lib/security/rate-limit";
import { requestContext } from "@/lib/security/request";
import { fieldErrors, schemaForFormKey } from "@/lib/validation/enquiry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 32 * 1024;

/**
 * POST /api/v1/enquiries — the single secure submission endpoint for all 14 public forms.
 * Responses: 201 persisted (reference), 200 idempotent replay, 4xx client errors with
 * field messages, 429 rate limited, 503 not stored (client must show a retry state).
 */
export async function POST(req: Request) {
  const ctx = requestContext(req.headers);
  const parsed = await readJson(req, MAX_BODY_BYTES);
  if (parsed instanceof NextResponse) return parsed;

  const idemKey = req.headers.get("idempotency-key") ?? "";
  if (!IDEMPOTENCY_KEY_PATTERN.test(idemKey)) {
    return apiError(400, "bad_request", "A valid Idempotency-Key header is required.");
  }

  try {
    const ipLimit = await rateLimit(`enquiry:ip:${ctx.ipHash ?? "unknown"}`, ctx.ipHash ? 10 : 200, 600);
    if (!ipLimit.allowed) {
      return apiError(429, "rate_limited", "Too many submissions. Please wait a few minutes and try again.", { retryAfter: ipLimit.retryAfterSeconds });
    }
  } catch (err) {
    logger.error("enquiry.rate_limit_unavailable", { requestId: ctx.requestId, err });
    return apiError(503, "unavailable", "We could not save your enquiry right now. Nothing was submitted — please try again shortly.");
  }

  const body = parsed.body as { formKey?: unknown };
  const entry = typeof body?.formKey === "string" ? schemaForFormKey(body.formKey) : null;
  if (!entry) return apiError(400, "bad_request", "Unknown form.");

  const result = entry.schema.safeParse(parsed.body);
  if (!result.success) {
    return apiError(422, "validation_failed", "Please correct the highlighted fields.", { fields: fieldErrors(result.error) });
  }
  if (result.data.website_confirm) {
    // Honeypot filled: reject without storing. Never return a fake success.
    return apiError(400, "bad_request", "Your submission could not be accepted.");
  }

  const hash = requestHash(parsed.body);
  try {
    const existing = await lookupIdempotency("enquiry", idemKey, hash);
    if (existing.state === "replay") return apiJson(existing.body, 200);
    if (existing.state === "conflict") {
      return apiError(409, "idempotency_conflict", "This submission key was already used for different details. Please reload the form.");
    }

    const emailLimit = await rateLimit(`enquiry:email:${hashIdentifier(result.data.email)}:${entry.form.key}`, 5, 3600);
    if (!emailLimit.allowed) {
      return apiError(429, "rate_limited", "We have already received several enquiries from this email address. Our team will be in touch.", {
        retryAfter: emailLimit.retryAfterSeconds,
      });
    }

    const created = await submitEnquiry(result.data, { idempotencyKey: idemKey, requestHash: hash });
    return apiJson(created, 201);
  } catch (err) {
    if (err instanceof IdempotencyRaceError) {
      const again = await lookupIdempotency("enquiry", idemKey, hash).catch(() => null);
      if (again?.state === "replay") return apiJson(again.body, 200);
    }
    if (!(err instanceof PersistenceError)) logger.error("enquiry.unexpected", { requestId: ctx.requestId, err });
    return apiError(503, "unavailable", "We could not save your enquiry right now. Nothing was submitted — please try again shortly.");
  }
}
