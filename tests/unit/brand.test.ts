import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { brandColors, toneScales, verticalAccents, grid } from "@/config/brand";

const css = fs.readFileSync("app/globals.css", "utf8").toLowerCase();

function contrast(a: string, b: string): number {
  const lum = (h: string) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("brand tokens (Sania Brand Guidelines)", () => {
  it("defines the three core brand colours in CSS exactly", () => {
    expect(brandColors).toEqual({ royalBlue: "#2E3A97", athensWhite: "#F0F0F2", blackRussian: "#030015" });
    expect(css).toContain("--color-royal: #2e3a97");
    expect(css).toContain("--color-athens: #f0f0f2");
    expect(css).toContain("--color-ink: #030015");
  });

  it("only uses hex colours that exist in the brand book tone scales (or white)", () => {
    const allowed = new Set([...Object.values(toneScales).flat().map((h) => h.toLowerCase()), "#ffffff"]);
    const used = Array.from(css.matchAll(/#[0-9a-f]{6}\b/g)).map((m) => m[0]);
    expect(used.filter((h) => !allowed.has(h))).toEqual([]);
  });

  it("vertical accents use brand-book colours with AA-safe text pairings", () => {
    const allowed = new Set(Object.values(toneScales).flat());
    for (const a of Object.values(verticalAccents)) {
      expect(allowed.has(a.base as never)).toBe(true);
      expect(contrast(a.base, a.on)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(a.deep, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("primary text and body colours meet WCAG AA on brand backgrounds", () => {
    expect(contrast("#030015", "#F0F0F2")).toBeGreaterThan(7);
    expect(contrast("#FFFFFF", "#2E3A97")).toBeGreaterThan(4.5);
    expect(contrast("#686673", "#F0F0F2")).toBeGreaterThanOrEqual(4.5); // muted text
  });

  it("uses Urbanist and the official grid", () => {
    expect(fs.readFileSync("app/layout.tsx", "utf8")).toContain("Urbanist");
    expect(grid.desktop).toMatchObject({ columns: 12, marginPx: 96, gutterPx: 24, maxContentPx: 1140 });
    expect(css).toContain("max-width: calc(1140px + 2 * var(--margin))");
  });
});
