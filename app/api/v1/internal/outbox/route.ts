import { env } from "@/lib/env";
import { apiError, apiJson } from "@/lib/api/http";
import { processOutboxBatch } from "@/lib/notifications/worker";
import { safeEqual } from "@/lib/security/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/v1/internal/outbox — invoked by a scheduler (cron) with
 * `Authorization: Bearer <OUTBOX_WORKER_SECRET>`. Alternative: `npm run outbox:work`.
 */
export async function POST(req: Request) {
  const secret = env().OUTBOX_WORKER_SECRET;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!secret || !given || !safeEqual(secret, given)) return apiError(401, "unauthorized", "Invalid credentials.");
  const report = await processOutboxBatch(50);
  return apiJson(report);
}
