/**
 * Verifies every route in the 111-route manifest resolves on a running server.
 *   BASE_URL=http://localhost:3000 npm run routes:check
 * Static routes must return 200; template routes are checked for a 404 on an unknown slug
 * (they render only verified records).
 */
import { ROUTE_MANIFEST } from "../config/routes";

const base = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

async function main() {
  let failed = 0;
  for (const r of ROUTE_MANIFEST) {
    const path = r.template ? r.path.replace(/\[[^\]]+\]/g, "zz-unknown") : r.path;
    const expected = r.template || r.path === "/404" ? 404 : 200;
    const res = await fetch(base + path, { redirect: "manual" });
    const ok = res.status === expected;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"} ${r.id} ${path} -> ${res.status} (expected ${expected})`);
  }
  console.log(`\n${ROUTE_MANIFEST.length - failed}/${ROUTE_MANIFEST.length} routes as expected.`);
  process.exit(failed ? 1 : 0);
}

main();
