import "server-only";
import { createHmac } from "node:crypto";
import { db } from "@/lib/database/client";
import { safeEqual, sha256Hex } from "./crypto";
import { isUniqueViolation } from "./idempotency";

/** Signed webhooks older than this are rejected even with a valid signature. */
export const WEBHOOK_TOLERANCE_SECONDS = 300;

export type WebhookVerdict =
  | { ok: true; eventId: string }
  | { ok: false; status: 400 | 401 | 409; reason: "missing_headers" | "bad_signature" | "stale" | "replay" };

/**
 * Verifies `x-sania-signature: t=<unix>,v1=<hex hmac-sha256(secret, "<t>.<rawBody>")>` and
 * `x-sania-event-id`, then records the event id so a replay is rejected (QA-026).
 * Providers with their own scheme get an adapter that maps to this contract.
 */
export async function verifyAndRecordWebhook(
  provider: string,
  secret: string,
  headers: Headers,
  rawBody: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<WebhookVerdict> {
  const sig = headers.get("x-sania-signature");
  const eventId = headers.get("x-sania-event-id");
  if (!sig || !eventId || !/^[A-Za-z0-9_.:-]{1,128}$/.test(eventId)) return { ok: false, status: 400, reason: "missing_headers" };

  const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=", 2) as [string, string]));
  const t = Number(parts.t);
  const v1 = parts.v1 ?? "";
  if (!Number.isInteger(t)) return { ok: false, status: 400, reason: "missing_headers" };

  const expected = createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex");
  if (!safeEqual(expected, v1)) return { ok: false, status: 401, reason: "bad_signature" };
  if (Math.abs(nowSeconds - t) > WEBHOOK_TOLERANCE_SECONDS) return { ok: false, status: 401, reason: "stale" };

  try {
    await db.webhookEvent.create({
      data: { provider, eventId, payloadHash: sha256Hex(rawBody), status: "RECEIVED" },
    });
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, status: 409, reason: "replay" };
    throw err;
  }
  return { ok: true, eventId };
}

export function signWebhook(secret: string, rawBody: string, t: number): string {
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex")}`;
}
