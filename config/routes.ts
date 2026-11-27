import { ROUTE_MANIFEST } from "./route-manifest";
import type { RouteEntry } from "./route-types";

export { ROUTE_MANIFEST };
export type { RouteEntry };

/**
 * Legacy prototype URLs (workbook "Page-by-Page QA") that are not in the V3 Complete Page Map.
 * They permanently redirect to their V3 equivalents (DEV-062). Trailing-slash variants are
 * normalised by Next.js before these rules apply.
 */
export const LEGACY_REDIRECTS: { source: string; destination: string }[] = [
  { source: "/cookies", destination: "/privacy/cookies" },
  { source: "/enquiry", destination: "/contact" },
  { source: "/enquiry/educational-institutions", destination: "/enquiry/partners/educational-institutions" },
  { source: "/enquiry/training-institutes", destination: "/enquiry/partners/training-institutes" },
  { source: "/enquiry/job-mitra-franchise", destination: "/enquiry/partners/job-mitra-franchise" },
  { source: "/enquiry/corporate", destination: "/enquiry/partners/corporate" },
  { source: "/enquiry/recruitment", destination: "/enquiry/partners/recruitment" },
  { source: "/enquiry/technology", destination: "/enquiry/partners/technology" },
  { source: "/enquiry/international", destination: "/enquiry/partners/international" },
];

const byPath = new Map(ROUTE_MANIFEST.map((r) => [r.path, r]));

export function routeForPath(path: string): RouteEntry | undefined {
  return byPath.get(path);
}

function templateToRegex(path: string): RegExp {
  const escaped = path
    .split("/")
    .map((seg) => (seg.startsWith("[") ? "[a-z0-9-]+" : seg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
    .join("/");
  return new RegExp(`^${escaped}$`);
}

const templates = ROUTE_MANIFEST.filter((r) => r.template).map((r) => ({ entry: r, re: templateToRegex(r.path) }));

/** Resolves a concrete path to its manifest entry, matching template routes when needed. */
export function matchRoute(path: string): RouteEntry | undefined {
  const clean = path.split(/[?#]/)[0] ?? path;
  return byPath.get(clean) ?? templates.find((t) => t.re.test(clean))?.entry;
}

/** True when an internal href points at a route in the manifest. */
export function isRegisteredHref(href: string): boolean {
  if (!href.startsWith("/")) return false;
  return Boolean(matchRoute(href));
}
