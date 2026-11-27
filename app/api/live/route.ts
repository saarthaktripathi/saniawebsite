export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liveness probe for the hosting platform's health checks. Deliberately does NOT touch the
 * database, so frequent probes let a serverless database (e.g. Neon free tier) suspend when idle.
 * Use /api/health for a full readiness check (database reachable + UTF-8).
 */
export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
