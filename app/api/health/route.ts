import { db } from "@/lib/database/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liveness/readiness probe for uptime monitoring. Reveals no configuration details.
 * A database whose encoding is not UTF-8 is reported as degraded: it would reject valid
 * enquiries containing characters such as "₹".
 */
export async function GET() {
  const started = Date.now();
  try {
    const [row] = await db.$queryRaw<{ encoding: string }[]>`SELECT current_setting('server_encoding') AS encoding`;
    const utf8 = row?.encoding === "UTF8";
    return Response.json(
      { status: utf8 ? "ok" : "degraded", db: utf8 ? "ok" : "encoding_not_utf8", ms: Date.now() - started },
      { status: utf8 ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ status: "degraded", db: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
