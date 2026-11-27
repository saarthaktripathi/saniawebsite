import { describe, expect, it } from "vitest";
import { isRegisteredHref } from "@/config/routes";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { PRIMARY_NAV, FOOTER_COLUMNS, LEGAL_LINKS } from "@/config/navigation";
import { AUDIENCES } from "@/config/audiences";
import { partnershipsMeta } from "@/config/partnerships";
import { verticalContent } from "@/content/verticals";
import { partnerships, partnershipHub } from "@/content/partnerships";
import { platforms, platformHub } from "@/content/platforms";
import * as corporate from "@/content/corporate";
import * as legal from "@/content/legal";
import type { VerticalSectionKey } from "@/content/types";

const ALL_CONTENT = { verticalContent, partnerships, partnershipHub, platforms, platformHub, corporate, legal, PRIMARY_NAV, FOOTER_COLUMNS, LEGAL_LINKS, AUDIENCES, verticals, partnershipsMeta };

function collect(value: unknown, key: string, out: { hrefs: string[]; strings: string[] }) {
  if (typeof value === "string") {
    if (key === "href" || key === "formHref") out.hrefs.push(value);
    else out.strings.push(value);
  } else if (Array.isArray(value)) value.forEach((v) => collect(v, key, out));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) collect(v, k, out);
}

const found = { hrefs: [] as string[], strings: [] as string[] };
collect(ALL_CONTENT, "", found);

describe("content integrity", () => {
  it("every CTA and link points at a registered route (no dead links)", () => {
    const bad = found.hrefs.filter((h) => !isRegisteredHref(h));
    expect(bad).toEqual([]);
    expect(found.hrefs.length).toBeGreaterThan(300);
  });

  it("contains no invented contact details or URLs", () => {
    const phone = /(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/;
    const email = /[\w.+-]+@[\w-]+\.[a-z]{2,}/i;
    const url = /https?:\/\//i;
    const offenders = found.strings.filter((s) => phone.test(s) || email.test(s) || url.test(s));
    expect(offenders).toEqual([]);
  });

  it("makes no unqualified guarantee or percentage claims", () => {
    const percent = found.strings.filter((s) => /\d+\s?%/.test(s));
    expect(percent).toEqual([]);
    // Questions ("Will Sania guarantee me a job?") are answered in the negative; statements must negate.
    const guarantees = found.strings.filter(
      (s) => /guarante/i.test(s) && !s.trim().endsWith("?") && !/\b(no|not|never|nothing|cannot|without|nor)\b[^.]*guarante|n['’]t[^.]*guarante|guarante[^.]*\b(not|never)\b/i.test(s),
    );
    expect(guarantees).toEqual([]);
  });

  it("each vertical landing page has all 14 sections in a distinct order", () => {
    const keys: VerticalSectionKey[] = ["audiences", "coreServices", "features", "serviceModels", "howItWorks", "eligibility", "operationalProcess", "sectors", "connected", "platform", "coverage", "partnership", "topics", "faqs"];
    const orders = new Set<string>();
    for (const v of VERTICAL_ORDER) {
      const c = verticalContent[v];
      expect([...c.sectionOrder].sort()).toEqual([...keys].sort());
      orders.add(c.sectionOrder.join(","));
      expect(c.faqs.length).toBeGreaterThanOrEqual(4);
      expect(c.features.length).toBeGreaterThanOrEqual(1);
      for (const t of c.topics) {
        expect(t.related.length).toBeGreaterThanOrEqual(3);
        expect(t.related.some((r) => r.href === `/verticals/${v}`)).toBe(true);
      }
    }
    expect(orders.size).toBe(7);
  });

  it("partnership pages carry all ten required elements", () => {
    for (const p of Object.values(partnerships)) {
      expect(p.overview.length).toBeGreaterThan(0);
      expect(p.involves.length).toBeGreaterThan(0);
      expect(p.idealProfile.length).toBeGreaterThan(0);
      expect(p.qualification.length).toBeGreaterThan(0);
      expect(p.process.length).toBeGreaterThan(0);
      expect(p.dueDiligence.length).toBeGreaterThan(0);
      expect(p.disclosures.length).toBeGreaterThan(0);
      expect(p.related.length).toBeGreaterThan(0);
      expect(p.faqs.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("platform pages never present unreleased products as available", () => {
    for (const p of Object.values(platforms)) {
      // Statements (not FAQ questions) must not invite sign-in, registration or downloads.
      const statements = JSON.stringify({ hero: p.hero, purpose: p.purpose, caps: p.plannedCapabilities, fallback: p.fallback, answers: p.faqs.map((f) => f.a) }).toLowerCase();
      expect(statements).not.toMatch(/download (the|our) app|app store|google play|log in now|sign up now|register now/);
      expect(p.fallback.href.startsWith("/")).toBe(true);
    }
  });

  it("legal notices have version identifiers for consent records", () => {
    for (const v of Object.values(legal.NOTICE_VERSIONS)) expect(v).toMatch(/draft/);
  });
});
