import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LEGACY_REDIRECTS, ROUTE_MANIFEST, isRegisteredHref, matchRoute } from "@/config/routes";
import { VERTICAL_ORDER } from "@/config/verticals";
import { verticalContent } from "@/content/verticals";
import { PARTNERSHIP_ORDER } from "@/config/partnerships";
import { PLATFORM_ORDER } from "@/config/platforms";
import { FORMS } from "@/config/forms";

/** Converts app/(group)/a/[b]/page.tsx files into route patterns. */
function pagePatterns(): RegExp[] {
  const out: RegExp[] = [];
  const walk = (dir: string, segs: string[]) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) {
        const s = e.name.startsWith("(") ? segs : [...segs, e.name];
        walk(path.join(dir, e.name), s);
      } else if (e.name === "page.tsx") {
        const p = "/" + segs.map((s) => (s.startsWith("[") ? "[^/]+" : s)).join("/");
        out.push(new RegExp(`^${p === "/" ? "/" : p}$`));
      }
    }
  };
  walk(path.resolve("app"), []);
  return out;
}

/** Expands a manifest path into a concrete example path for matching. */
function concrete(p: string): string {
  return p.replace(/\[[^\]]+\]/g, "example");
}

describe("route manifest (workbook Complete Page Map)", () => {
  it("contains exactly 111 routes with unique ids and paths", () => {
    expect(ROUTE_MANIFEST).toHaveLength(111);
    expect(new Set(ROUTE_MANIFEST.map((r) => r.id)).size).toBe(111);
    expect(new Set(ROUTE_MANIFEST.map((r) => r.path)).size).toBe(111);
    expect(ROUTE_MANIFEST[0]!.id).toBe("PG-001");
    expect(ROUTE_MANIFEST[110]!.id).toBe("PG-111");
  });

  it("every manifest route is implemented by a page (or the not-found page for /404)", () => {
    const patterns = pagePatterns();
    const missing = ROUTE_MANIFEST.filter((r) => r.path !== "/404" && !patterns.some((re) => re.test(concrete(r.path))));
    expect(missing.map((m) => m.path)).toEqual([]);
    expect(fs.existsSync(path.resolve("app/not-found.tsx"))).toBe(true);
  });

  it("nested vertical routes match the content topics exactly and in order", () => {
    for (const v of VERTICAL_ORDER) {
      const fromMap = ROUTE_MANIFEST.filter((r) => r.path.startsWith(`/verticals/${v}/`)).map((r) => r.path.split("/").pop());
      expect(verticalContent[v].topics.map((t) => t.slug)).toEqual(fromMap);
    }
  });

  it("has the seven verticals, seven partnerships, four platforms and fourteen forms", () => {
    for (const v of VERTICAL_ORDER) expect(matchRoute(`/verticals/${v}`)).toBeTruthy();
    for (const p of PARTNERSHIP_ORDER) expect(matchRoute(`/partnerships/${p}`)).toBeTruthy();
    for (const p of PLATFORM_ORDER) expect(matchRoute(`/platforms/${p}`)).toBeTruthy();
    expect(FORMS).toHaveLength(14);
    for (const f of FORMS) expect(isRegisteredHref(f.path)).toBe(true);
  });

  it("legacy prototype routes redirect to registered V3 routes", () => {
    for (const r of LEGACY_REDIRECTS) {
      expect(isRegisteredHref(r.destination)).toBe(true);
      expect(matchRoute(r.source)).toBeUndefined();
    }
  });

  it("matches template routes and rejects unknown paths", () => {
    expect(matchRoute("/locations/pune")?.id).toBe("PG-018");
    expect(matchRoute("/locations/pune/payroll-solutions")?.id).toBe("PG-019");
    expect(isRegisteredHref("/enquiry/support?concern=security")).toBe(true);
    expect(isRegisteredHref("/does-not-exist")).toBe(false);
    expect(isRegisteredHref("https://example.com")).toBe(false);
  });
});
