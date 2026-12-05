import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { absoluteUrl } from "@/lib/site";
import { JsonLd } from "@/components/seo/json-ld";

export interface Crumb {
  label: string;
  href: string;
}

/** Visible breadcrumb trail plus BreadcrumbList structured data. Last item is the current page. */
export function Breadcrumbs({ items, tone = "light" }: { items: Crumb[]; tone?: "light" | "dark" }) {
  const trail = [{ label: "Home", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-caption md:text-small">
        <ol className="flex flex-wrap items-center gap-1.5">
          {trail.map((c, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={c.href} className="flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className={`font-bold ${tone === "dark" ? "text-white" : "text-fg"}`}>
                    {c.label}
                  </span>
                ) : (
                  <>
                    <Link href={c.href} className={`-my-2 inline-block py-2 underline-offset-4 hover:underline ${tone === "dark" ? "text-white/85" : "text-fg-muted"}`}>
                      {c.label}
                    </Link>
                    <ChevronRight aria-hidden className={`size-3.5 ${tone === "dark" ? "text-white/70" : "text-fg-faint"}`} />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: absoluteUrl(c.href) })),
        }}
      />
    </>
  );
}
