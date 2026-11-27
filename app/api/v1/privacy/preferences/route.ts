import { NextResponse } from "next/server";
import { apiError, apiJson, readJson } from "@/lib/api/http";
import { withdrawMarketing } from "@/lib/privacy/privacy-service";
import { hashIdentifier } from "@/lib/security/crypto";
import { rateLimit } from "@/lib/security/rate-limit";
import { requestContext } from "@/lib/security/request";
import { fieldErrors } from "@/lib/validation/enquiry";
import { preferencesSchema } from "@/lib/validation/privacy";
import { logger } from "@/lib/logging/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NEUTRAL = "If we hold marketing permission for this email address, it has now been withdrawn. You will continue to receive messages needed to respond to an open enquiry.";

/**
 * POST /api/v1/privacy/preferences — withdraw optional marketing permission. Opt-in is only
 * possible on a form alongside its notice, so this endpoint can only reduce processing.
 */
export async function POST(req: Request) {
  const ctx = requestContext(req.headers);
  const parsed = await readJson(req, 4 * 1024);
  if (parsed instanceof NextResponse) return parsed;
  const result = preferencesSchema.safeParse(parsed.body);
  if (!result.success) return apiError(422, "validation_failed", "Please enter a valid email address.", { fields: fieldErrors(result.error) });
  if (result.data.website_confirm) return apiError(400, "bad_request", "Your request could not be accepted.");
  try {
    const ipLimit = await rateLimit(`prefs:ip:${ctx.ipHash ?? "unknown"}`, ctx.ipHash ? 10 : 200, 3600);
    const emailLimit = await rateLimit(`prefs:email:${hashIdentifier(result.data.email)}`, 5, 3600);
    if (!ipLimit.allowed || !emailLimit.allowed) return apiError(429, "rate_limited", "Too many requests. Please try again later.");
    await withdrawMarketing(result.data.email);
    return apiJson({ message: NEUTRAL });
  } catch (err) {
    logger.error("privacy.preferences_failed", { requestId: ctx.requestId, err });
    return apiError(503, "unavailable", "We could not update your preferences right now. Please try again shortly.");
  }
}
