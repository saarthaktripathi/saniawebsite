"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { PRIMARY_NAV, type NavSection } from "@/config/navigation";
import { verticalAccents } from "@/config/brand";
import { buttonClass } from "@/components/ui/button";
import { Logo } from "./logo";

function isActive(pathname: string, section: NavSection): boolean {
  return section.links.some((l) => pathname === l.href || (l.href !== "/" && pathname.startsWith(`${l.href}/`))) || pathname.startsWith(`${section.href}/`) || pathname === section.href;
}

function DesktopMenu({ section, open, onToggle, onClose }: { section: NavSection; open: boolean; onToggle: () => void; onClose: () => void }) {
  const pathname = usePathname();
  const panelId = useId();
  const active = isActive(pathname, section);
  return (
    <li className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={`flex min-h-11 items-center gap-1 rounded-control px-3 py-2 text-small font-bold hover:bg-athens ${active ? "text-royal" : "text-ink"}`}
      >
        {section.label}
        {active && <span className="sr-only">(current section)</span>}
        <ChevronDown aria-hidden className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {active && <span aria-hidden className="absolute inset-x-3 -bottom-[13px] h-1 rounded-full bg-royal" />}
      <div
        id={panelId}
        hidden={!open}
        className={`absolute top-full z-50 mt-3 rounded-card bg-white p-3 shadow-xl ring-1 ring-ink-100 ${
          section.kind === "mega" ? "left-1/2 w-[min(860px,90vw)] -translate-x-1/2 p-6" : "left-0 w-72"
        }`}
      >
        {section.kind === "mega" ? (
          <>
            <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-ink-100 pb-4">
              <p className="font-bold">One Company. Seven Specialized Verticals.</p>
              <Link href="/verticals" onClick={onClose} className="text-small font-bold text-royal underline-offset-4 hover:underline">
                All verticals
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-2 lg:grid-cols-3">
              {section.links.map((l) => {
                const key = l.href.split("/").pop() as keyof typeof verticalAccents;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={onClose}
                      aria-current={pathname === l.href ? "page" : undefined}
                      className="flex h-full gap-3 rounded-control p-3 hover:bg-athens"
                    >
                      <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full" style={{ backgroundColor: verticalAccents[key]?.base }} />
                      <span>
                        <span className="block font-bold">Sania {l.label}</span>
                        <span className="block text-caption text-ink-600">{l.description}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <ul>
            {section.links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={onClose}
                  aria-current={pathname === l.href ? "page" : undefined}
                  className="block rounded-control px-3 py-2.5 text-small font-semibold hover:bg-athens aria-[current=page]:text-royal"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Close menus on route change.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenIndex(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenIndex(null);
    }
    function onClick(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenIndex(null);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (mobileOpen && !d.open) d.showModal();
    if (!mobileOpen && d.open) {
      d.close();
      menuButtonRef.current?.focus();
    }
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container-brand flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <Logo height={34} />
        <nav ref={navRef} aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {PRIMARY_NAV.map((section, i) => (
              <DesktopMenu
                key={section.label}
                section={section}
                open={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? null : i)}
                onClose={() => setOpenIndex(null)}
              />
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/search" className="grid min-h-11 min-w-11 place-items-center rounded-control hover:bg-athens" aria-label="Search">
            <Search aria-hidden className="size-5" />
          </Link>
          {/* max-md:hidden, not hidden + md:inline-flex: the button base class sets inline-flex, which beat a plain `hidden`. */}
          <Link href="/contact" className={buttonClass("primary", "md", "whitespace-nowrap max-md:hidden")}>
            Contact Sania
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
            className="grid min-h-11 min-w-11 place-items-center rounded-control hover:bg-athens xl:hidden"
          >
            <Menu aria-hidden className="size-6" />
            <span className="sr-only">Open menu</span>
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label="Site menu"
        onClose={() => setMobileOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) setMobileOpen(false);
        }}
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-md overflow-y-auto bg-white p-0 backdrop:bg-ink/50"
      >
        <div className="sticky top-0 flex h-[72px] items-center justify-between border-b border-ink-100 bg-white px-4">
          <Logo height={30} />
          <button type="button" onClick={() => setMobileOpen(false)} className="grid min-h-11 min-w-11 place-items-center rounded-control hover:bg-athens">
            <X aria-hidden className="size-6" />
            <span className="sr-only">Close menu</span>
          </button>
        </div>
        <nav aria-label="Mobile" className="px-4 pb-10 pt-2">
          {PRIMARY_NAV.map((section) => (
            <details key={section.label} className="group border-b border-ink-100" open={isActive(pathname, section)}>
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 font-bold [&::-webkit-details-marker]:hidden">
                {section.label}
                <ChevronDown aria-hidden className="size-5 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="pb-3">
                {section.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={pathname === l.href ? "page" : undefined}
                      className="block rounded-control px-3 py-3 text-small font-semibold hover:bg-athens aria-[current=page]:bg-athens aria-[current=page]:text-royal"
                    >
                      {section.kind === "mega" ? `Sania ${l.label}` : l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          <div className="mt-6 grid gap-3">
            <Link href="/find-your-sania-solution" className={buttonClass("brand", "md")}>
              Find your Sania solution
            </Link>
            <Link href="/contact" className={buttonClass("secondary", "md")}>
              Contact Sania
            </Link>
          </div>
        </nav>
      </dialog>
    </header>
  );
}
