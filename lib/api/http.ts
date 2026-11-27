import "server-only";
import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/site";
import { isSameOrigin } from "@/lib/security/request";

export type ApiErrorCode =
  | "bad_request"
  | "forbidden_origin"
  | "payload_too_large"
  | "unsupported_media_type"
  | "validation_failed"
  | "rate_limited"
  | "idempotency_conflict"
  | "unavailable"
  | "unauthorized"
  | "forbidden"
  | "not_found";

export function apiError(
  status: number,
  error: ApiErrorCode,
  message: string,
  extra?: { fields?: Record<string, string>; retryAfter?: number },
): NextResponse {
  const res = NextResponse.json({ error, message, ...(extra?.fields ? { fields: extra.fields } : {}) }, { status });
  if (extra?.retryAfter) res.headers.set("Retry-After", String(extra.retryAfter));
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export function apiJson(body: unknown, status = 200): NextResponse {
  const res = NextResponse.json(body, { status });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

/**
 * Reads a JSON body with a hard size cap and media-type check. Returns a NextResponse on
 * failure so handlers can `if (r instanceof NextResponse) return r`.
 */
export async function readJson(req: Request, maxBytes: number): Promise<{ raw: string; body: unknown } | NextResponse> {
  if (!isSameOrigin(req.headers, new URL(siteUrl()).origin)) {
    return apiError(403, "forbidden_origin", "Cross-origin requests are not allowed.");
  }
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) {
    return apiError(415, "unsupported_media_type", "Expected application/json.");
  }
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return apiError(413, "payload_too_large", "Request is too large.");
  const raw = await req.text();
  if (Buffer.byteLength(raw) > maxBytes) return apiError(413, "payload_too_large", "Request is too large.");
  try {
    return { raw, body: JSON.parse(raw) };
  } catch {
    return apiError(400, "bad_request", "Malformed JSON.");
  }
}
