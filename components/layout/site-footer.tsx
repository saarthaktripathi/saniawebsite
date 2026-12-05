import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FOOTER_COLUMNS, LEGAL_LINKS } from "@/config/navigation";
import { messaging } from "@/config/brand";
import { LEGAL_NAME } from "@/lib/site";
import { getSocialAccounts } from "@/lib/public-data";
import { buttonClass } from "@/components/ui/button";
import { Logo } from "./logo";
import styles from "./chrome.module.css";

export async function SiteFooter() {
  // Only verified + published official accounts render (V3-051, QA: no invented handles).
  const social = await getSocialAccounts("corporate");
  return (
    <footer
      className="relative isolate mt-16 overflow-hidden border-t border-line bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-royal-800)_55%,transparent)_0%,var(--color-ink)_45%)] text-white shadow-[0_-40px_90px_-50px_color-mix(in_srgb,#3a4ac0_80%,transparent)]"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Site footer
      </h2>
      {/* Edge glow and two brand pools of light. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,#adb4e6,#19b194,#b7d437,#ed5735,transparent)] opacity-70" />
      <span aria-hidden className="pointer-events-none absolute -left-40 top-10 -z-10 size-[34rem] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,#3a4ac0_35%,transparent),transparent_70%)]" />
      <span aria-hidden className="pointer-events-none absolute -bottom-40 -right-32 -z-10 size-[30rem] rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,#19b194_20%,transparent),transparent_70%)]" />

      <div className="container-brand pb-10 pt-16 md:pb-14 md:pt-24">
        {/* Brand moment: the positioning line, large, rising into view. */}
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p
            className={`${styles.statement} max-w-3xl bg-[linear-gradient(100deg,#f0f0f2_0%,#adb4e6_45%,#a6f2e4_75%,#d5e689_100%)] bg-clip-text text-[clamp(2.5rem,1.4rem+4.6vw,5.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-transparent`}
          >
            {messaging.positioning}
          </p>
          <div className="flex flex-wrap gap-3 max-sm:*:w-full">
            <Link href="/contact" className={buttonClass("inverse", "lg")}>
              Contact Sania
            </Link>
            <Link href="/find-your-sania-solution" className={buttonClass("secondary", "lg")}>
              Find your solution
            </Link>
          </div>
        </div>

        {/* Glass panel with the link columns. */}
        <div className="relative mt-14 rounded-[2rem] bg-[color-mix(in_srgb,var(--color-royal-800)_38%,transparent)] p-6 shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_30px_70px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10 sm:p-8 md:mt-20 md:p-12">
          <span aria-hidden className={styles.sheen} />
          <div className="relative grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Logo variant="white" height={40} />
              <p className="mt-6 max-w-sm text-small text-white/80">{messaging.summary}</p>
              <p className="mt-4 text-caption font-bold text-white">{messaging.ecosystem}</p>
              {social.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Official social channels">
                  {social.map((s) => (
                    <li key={s.url}>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-small font-bold text-white ring-1 ring-white/20 transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-white/10 hover:shadow-lift"
                      >
                        {s.label}
                        <ArrowUpRight aria-hidden className="size-4" />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:col-span-8">
              {FOOTER_COLUMNS.map((col) => (
                <nav key={col.heading} aria-label={col.heading}>
                  <h3 className="text-caption font-extrabold uppercase tracking-[0.1em] text-royal-200 md:text-small">{col.heading}</h3>
                  <ul className="mt-4 space-y-1.5 md:mt-5 md:space-y-2">
                    {col.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} className={`${styles.footLink} inline-block py-1 text-small text-white/80 hover:text-white focus-visible:text-white`}>
                          {l.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-brand flex flex-col gap-4 py-7 text-caption text-white/75 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} {LEGAL_NAME}. Corporate registration details are published on the{" "}
            <Link href="/corporate-information" className="underline underline-offset-4 hover:text-white">
              Corporate Information
            </Link>{" "}
            page once verified.
          </p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-5">
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`${styles.footLink} inline-block py-2 hover:text-white focus-visible:text-white`}>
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
