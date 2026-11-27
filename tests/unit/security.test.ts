import { describe, expect, it } from "vitest";
import { validateUpload } from "@/lib/security/upload";
import { redactForLog } from "@/lib/logging/logger";
import { addBusinessHours } from "@/lib/crm/business-hours";
import { distanceKm } from "@/components/locations/city-search";
import { csvCell } from "@/app/api/v1/admin/enquiries/export/route";
import { redactForAi } from "@/lib/ai/service";
import { backoffMs } from "@/lib/notifications/worker";
import { renderEmail } from "@/lib/notifications/templates";
import { runtimeConnectionString } from "@/lib/database/connection-string";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

describe("upload validation (QA-025)", () => {
  it("accepts a real PNG", () => {
    expect(validateUpload("photo.png", "image/png", PNG)).toMatchObject({ ok: true });
  });
  it("rejects disguised, oversized, empty and scriptable files", () => {
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(validateUpload("photo.png", "image/png", exe)).toEqual({ ok: false, reason: "signature_mismatch" });
    expect(validateUpload("photo.php", "image/png", PNG)).toEqual({ ok: false, reason: "extension_mismatch" });
    expect(validateUpload("x.svg", "image/svg+xml", PNG)).toEqual({ ok: false, reason: "type_not_allowed" });
    expect(validateUpload("x.png", "image/png", new Uint8Array())).toEqual({ ok: false, reason: "empty_file" });
    expect(validateUpload("x.png", "image/png", new Uint8Array(6 * 1024 * 1024))).toEqual({ ok: false, reason: "too_large" });
  });
});

describe("log redaction (DEV-068)", () => {
  it("never logs passwords, tokens, emails, phones or form contents", () => {
    const out = JSON.stringify(redactForLog({ password: "p", token: "t", email: "a@b", phone: "1", details: { x: 1 }, reference: "SJB-1", formKey: "general" }));
    expect(out).not.toMatch(/"p"|"t"|a@b|"x"/);
    expect(out).toContain("SJB-1");
    expect(out).toContain("general");
  });
});

describe("CSV export", () => {
  it("neutralises spreadsheet formula injection", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("@SUM(1)")).toBe(`"'@SUM(1)"`);
    expect(csvCell("plain")).toBe(`"plain"`);
  });
});

describe("AI data minimisation", () => {
  it("redacts contact details before sending text to a provider", () => {
    expect(redactForAi("mail me at x.y@corp.in or +91 98765 43210, see https://evil.example/a")).toBe("mail me at [email] or [phone], see [url]");
  });
});

describe("business hours SLA", () => {
  const cfg = { timeZoneOffsetMinutes: 330, days: [1, 2, 3, 4, 5], start: "09:30", end: "18:00", holidays: ["2026-12-25"] };
  it("rolls over evenings, weekends and holidays", () => {
    // Thu 24 Dec 2026 17:00 IST + 2h → 1h Thu, holiday Fri, weekend → Mon 28 Dec 10:30 IST
    const from = new Date("2026-12-24T11:30:00Z");
    expect(addBusinessHours(from, 2, cfg).toISOString()).toBe("2026-12-28T05:00:00.000Z");
  });
});

describe("misc", () => {
  it("computes city distances on-device", () => {
    expect(Math.round(distanceKm(12.9716, 77.5946, 17.385, 78.4867))).toBeGreaterThan(490);
  });
  it("backs off exponentially with a cap", () => {
    expect(backoffMs(1)).toBe(60_000);
    expect(backoffMs(3)).toBe(240_000);
    expect(backoffMs(50)).toBe(6 * 3600_000);
  });
  it("never echoes submitted form content in acknowledgement emails", () => {
    const e = renderEmail("enquiry.acknowledgement", { name: "Asha", reference: "SJB-TS-2026-ABCDEF", formTitle: "Hiring requirement", details: "SECRET" });
    expect(e.text).toContain("SJB-TS-2026-ABCDEF");
    expect(e.text).not.toContain("SECRET");
    expect(e.text).toMatch(/never ask you to pay/);
  });
});

describe("database connection strings", () => {
  it("upgrades Neon-style sslmode=require to explicit verify-full and drops channel_binding", () => {
    expect(runtimeConnectionString("postgresql://u:p@ep-x.ap-southeast-1.aws.neon.tech/sania?sslmode=require&channel_binding=require")).toBe(
      "postgresql://u:p@ep-x.ap-southeast-1.aws.neon.tech/sania?sslmode=verify-full",
    );
  });
  it("leaves local URLs untouched", () => {
    expect(runtimeConnectionString("postgresql://postgres:postgres@127.0.0.1:54329/sania_local")).toBe("postgresql://postgres:postgres@127.0.0.1:54329/sania_local");
  });
});
