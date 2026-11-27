import type { MetadataRoute } from "next";
import { absoluteUrl, indexingEnabled } from "@/lib/site";

/** Staging/preview blocks all crawling; production allows public pages only after the SEO gate (DEV-060). */
export default function robots(): MetadataRoute.Robots {
  if (!indexingEnabled()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/enquiry/confirmation", "/search"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
