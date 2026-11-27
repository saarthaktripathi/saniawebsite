import { db } from "@/lib/database/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness/readiness probe for uptime monitoring. Reveals no configuration details. */
export async function GET() {
  const started = Date.now();
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", db: "ok", ms: Date.now() - started }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ status: "degraded", db: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
