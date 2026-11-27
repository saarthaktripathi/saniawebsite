/**
 * Public site settings that are safe to read during static rendering (no secrets).
 * Values come from build/runtime environment with conservative defaults: preview mode and
 * indexing disabled unless explicitly enabled after the SEO release gate.
 */
export const SITE_NAME = "Sania Job Bowl";
export const LEGAL_NAME = "Sania Job Bowl Pvt. Ltd.";

export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function isPreview(): boolean {
  return (process.env.RELEASE_STAGE ?? "preview") !== "production";
}

export function indexingEnabled(): boolean {
  return process.env.SITE_INDEXING === "enabled" && !isPreview();
}

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path === "/" ? "" : path}`;
}
