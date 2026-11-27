import Link from "next/link";
import { FOOTER_COLUMNS, LEGAL_LINKS } from "@/config/navigation";
import { messaging } from "@/config/brand";
import { LEGAL_NAME } from "@/lib/site";
import { getSocialAccounts } from "@/lib/public-data";
import { Logo } from "./logo";

export async function SiteFooter() {
  // Only verified + published official accounts render (V3-051, QA: no invented handles).
  const social = await getSocialAccounts("corporate");
  return (
    <footer className="bg-ink text-white" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Site footer
      </h2>
      <div className="container-brand grid gap-12 py-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo variant="white" height={36} />
          <p className="mt-6 max-w-sm text-small text-white/80">{messaging.summary}</p>
          <p className="mt-4 text-caption font-bold text-white">{messaging.ecosystem}</p>
          {social.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-3" aria-label="Official social channels">
              {social.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-control px-2 py-1 text-small font-bold text-white underline underline-offset-4 hover:text-royal-200">
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4 lg:col-span-8">
          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.heading} aria-label={col.heading}>
              <h3 className="text-small font-extrabold uppercase tracking-[0.08em] text-royal-200">{col.heading}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-small text-white/85 underline-offset-4 hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="container-brand flex flex-col gap-4 py-6 text-caption text-white/75 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {LEGAL_NAME}. Corporate registration details are published on the{" "}
            <Link href="/corporate-information" className="underline underline-offset-4 hover:text-white">
              Corporate Information
            </Link>{" "}
            page once verified.
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="underline-offset-4 hover:text-white hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
