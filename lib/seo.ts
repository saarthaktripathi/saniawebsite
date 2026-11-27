import type { Metadata } from "next";
import { getContentOverride } from "@/lib/public-data";
import { absoluteUrl, indexingEnabled } from "@/lib/site";

/**
 * Per-page metadata: unique title/description (CMS overrides win when published), canonical
 * URL, Open Graph and Twitter tags. `noindex` pages are never indexable regardless of the
 * global indexing switch (confirmation, search, unverified templates).
 */
export async function pageMetadata(
  path: string,
  defaults: { title: string; description: string },
  opts: { noindex?: boolean; type?: "website" | "article" } = {},
): Promise<Metadata> {
  const o = await getContentOverride(path);
  const title = o.metaTitle || defaults.title;
  const description = (o.metaDescription || defaults.description).slice(0, 300);
  const url = absoluteUrl(path);
  const index = indexingEnabled() && !opts.noindex;
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: index ? { index: true, follow: true } : { index: false, follow: !opts.noindex },
    openGraph: { title, description, url, type: opts.type ?? "website", siteName: "Sania Job Bowl", locale: "en_IN" },
    twitter: { card: "summary", title, description },
  };
}
