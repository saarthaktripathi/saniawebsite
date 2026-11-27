/**
 * Long-running notification worker (alternative to the cron endpoint).
 *   npm run outbox:work            # loop every 30 s
 *   npm run outbox:work -- --once  # single batch (for cron)
 */
import "dotenv/config";
import { processOutboxBatch } from "@/lib/notifications/worker";
import { db } from "@/lib/database/client";

const once = process.argv.includes("--once");

async function main() {
  do {
    const r = await processOutboxBatch(50);
    if (r.claimed) console.log(JSON.stringify({ event: "outbox.batch", ...r }));
    if (!once) await new Promise((res) => setTimeout(res, 30_000));
  } while (!once);
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
