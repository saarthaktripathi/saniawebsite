import { NextResponse } from "next/server";
import { apiError, apiJson, readJson } from "@/lib/api/http";
import { createPrivacyRequest } from "@/lib/privacy/privacy-service";
import { IDEMPOTENCY_KEY_PATTERN, lookupIdempotency, requestHash } from "@/lib/security/idempotency";
import { rateLimit } from "@/lib/security/rate-limit";
import { requestContext } from "@/lib/security/request";
import { fieldErrors } from "@/lib/validation/enquiry";
import { privacyRequestSchema } from "@/lib/validation/privacy";
import { logger } from "@/lib/logging/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/v1/privacy-requests — data-rights requests and grievances. */
export async function POST(req: Request) {
  const ctx = requestContext(req.headers);
  const parsed = await readJson(req, 16 * 1024);
  if (parsed instanceof NextResponse) return parsed;
  const key = req.headers.get("idempotency-key") ?? "";
  if (!IDEMPOTENCY_KEY_PATTERN.test(key)) return apiError(400, "bad_request", "A valid Idempotency-Key header is required.");

  const result = privacyRequestSchema.safeParse(parsed.body);
  if (!result.success) return apiError(422, "validation_failed", "Please correct the highlighted fields.", { fields: fieldErrors(result.error) });
  if (result.data.website_confirm) return apiError(400, "bad_request", "Your request could not be accepted.");

  try {
    const limit = await rateLimit(`privacy:ip:${ctx.ipHash ?? "unknown"}`, ctx.ipHash ? 5 : 100, 3600);
    if (!limit.allowed) return apiError(429, "rate_limited", "Too many requests. Please try again later.", { retryAfter: limit.retryAfterSeconds });
    const hash = requestHash(parsed.body);
    const existing = await lookupIdempotency("privacy", key, hash);
    if (existing.state === "replay") return apiJson(existing.body, 200);
    if (existing.state === "conflict") return apiError(409, "idempotency_conflict", "Please reload the form and try again.");
    const created = await createPrivacyRequest(result.data, { key, hash });
    return apiJson(created, 201);
  } catch (err) {
    logger.error("privacy.request_failed", { requestId: ctx.requestId, err });
    return apiError(503, "unavailable", "We could not save your request right now. Nothing was submitted — please try again shortly.");
  }
}
