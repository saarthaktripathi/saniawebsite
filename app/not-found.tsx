import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { buttonClass } from "@/components/ui/button";

export const metadata = { title: "Page not found", robots: { index: false } };

/** PG-039: helpful not-found page with discovery links (served with HTTP 404). */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="bg-surface-2">
        <div className="container-brand py-20 md:py-28">
          <p className="text-caption font-bold uppercase tracking-[0.08em] text-accent">Error 404</p>
          <h1 className="mt-3 text-h1">We could not find that page</h1>
          <p className="mt-6 max-w-2xl text-body text-fg-muted md:text-lead">The page may have moved, or the address may be mistyped. These links can help you find what you need.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className={buttonClass("primary", "lg")}>
              Go to the homepage
            </Link>
            <Link href="/search" className={buttonClass("secondary", "lg")}>
              Search the site
            </Link>
          </div>
          <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["Our seven verticals", "/verticals"],
                ["Find your solution", "/find-your-sania-solution"],
                ["Partnerships", "/partnerships"],
                ["Contact Sania", "/contact"],
              ] as const
            ).map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="block rounded-card bg-surface p-5 font-bold shadow-card hover:text-accent">
                  {label} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
