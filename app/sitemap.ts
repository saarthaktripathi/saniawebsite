import type { MetadataRoute } from "next";
import { ROUTE_MANIFEST } from "@/config/routes";
import { getPublishedPosts, getVerifiedCities } from "@/lib/public-data";
import { absoluteUrl, indexingEnabled } from "@/lib/site";

export const revalidate = 3600;

/** Never listed: utility pages that are always noindex. */
const EXCLUDED = new Set(["/search", "/enquiry/confirmation", "/404"]);

/**
 * Sitemap of approved, indexable routes only (DEV-059, V3-098). Empty until the SEO release
 * gate enables indexing. Template routes contribute only verified records with unique content.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingEnabled()) return [];
  const staticRoutes = ROUTE_MANIFEST.filter((r) => !r.template && !EXCLUDED.has(r.path)).map((r) => ({ url: absoluteUrl(r.path) }));
  const [posts, cities] = await Promise.all([getPublishedPosts(500), getVerifiedCities()]);
  const postUrls = posts.map((p) => ({ url: absoluteUrl(`/insights/${p.slug}`), lastModified: p.publishedAt }));
  const cityUrls = cities
    .filter((c) => c.indexable && c.localContent)
    .flatMap((c) => [
      { url: absoluteUrl(`/locations/${c.slug}`) },
      ...c.verticals.filter((v) => v.localContent && v.availability !== "UNAVAILABLE").map((v) => ({ url: absoluteUrl(`/locations/${c.slug}/${v.verticalKey}`) })),
    ]);
  // An empty insights listing is noindex, so it is not listed either.
  const listed = posts.length ? staticRoutes : staticRoutes.filter((e) => e.url !== absoluteUrl("/insights"));
  return [...listed, ...postUrls, ...cityUrls];
}
