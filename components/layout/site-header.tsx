"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Building2,
  CalendarClock,
  ChevronDown,
  Compass,
  Cpu,
  Flag,
  Globe,
  GraduationCap,
  Handshake,
  Info,
  Landmark,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  MapPin,
  Menu,
  Network,
  Newspaper,
  Plane,
  Scale,
  School,
  Search,
  ShieldCheck,
  Store,
  UserRound,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { PRIMARY_NAV, type NavLink, type NavSection } from "@/config/navigation";
import { verticalAccents } from "@/config/brand";
import { buttonClass } from "@/components/ui/button";
import { Logo } from "./logo";
import styles from "./chrome.module.css";

type VerticalKey = keyof typeof verticalAccents;

/** One icon per destination; anything unlisted gets an arrow. */
const ICONS: Record<string, LucideIcon> = {
  "/verticals/talent-solutions": Users,
  "/verticals/one-day-hiring": CalendarClock,
  "/verticals/payroll-solutions": Wallet,
  "/verticals/global-placements": Globe,
  "/verticals/educational-services": GraduationCap,
  "/verticals/skill-academy": Award,
  "/verticals/job-mitra": MapPin,
  "/about": Info,
  "/leadership": UserRound,
  "/company-profile": Building2,
  "/corporate-information": Landmark,
  "/careers": Briefcase,
  "/insights": Newspaper,
  "/business": Briefcase,
  "/business/india": Flag,
  "/business/international": Plane,
  "/find-your-sania-solution": Compass,
  "/locations": MapPin,
  "/partnerships": Handshake,
  "/partnerships/corporate": Building2,
  "/partnerships/educational-institutions": School,
  "/partnerships/training-institutes": Wrench,
  "/partnerships/job-mitra-franchise": Store,
  "/partnerships/recruitment": Users,
  "/partnerships/technology": Cpu,
  "/partnerships/international": Globe,
  "/platforms": Layers,
  "/platforms/talent-network": UserRound,
  "/platforms/campus-network": GraduationCap,
  "/platforms/employer-services": LayoutDashboard,
  "/platforms/partner-ecosystem": Network,
  "/contact": Mail,
  "/support": LifeBuoy,
  "/search": Search,
  "/grievance": Scale,
  "/privacy/requests": ShieldCheck,
};

/** Brand chips for list menus (fill + AA-safe icon colour), rotated item by item. */
const CHIPS = [
  { bg: "#3A4AC0", fg: "#FFFFFF" },
  { bg: "#19B194", fg: "#030015" },
  { bg: "#B7D437", fg: "#030015" },
  { bg: "#ED5735", fg: "#030015" },
  { bg: "#5358A6", fg: "#FFFFFF" },
  { bg: "#1EAE59", fg: "#030015" },
];

function chipFor(section: NavSection, link: NavLink, i: number) {
  if (section.kind === "mega") {
    const a = verticalAccents[link.href.split("/").pop() as VerticalKey];
    if (a) return { bg: a.base, fg: a.on };
  }
  return CHIPS[i % CHIPS.length]!;
}

function Chip({ section, link, i, size = "md" }: { section: NavSection; link: NavLink; i: number; size?: "sm" | "md" }) {
  const Icon = ICONS[link.href] ?? ArrowUpRight;
  const c = chipFor(section, link, i);
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-lg shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] transition-transform duration-200 group-hover/tile:scale-110 group-hover/tile:-rotate-3 ${size === "sm" ? "size-7" : "size-9"}`}
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-[1.1rem]"} strokeWidth={2.2} />
    </span>
  );
}

function isActive(pathname: string, section: NavSection): boolean {
  return section.links.some((l) => pathname === l.href || (l.href !== "/" && pathname.startsWith(`${l.href}/`))) || pathname.startsWith(`${section.href}/`) || pathname === section.href;
}

const tileClass =
  "group/tile flex h-full items-center gap-3 rounded-xl p-2.5 outline-offset-2 transition-[background-color,transform,box-shadow] duration-150 ease-out " +
  "hover:-translate-y-0.5 hover:bg-tint hover:shadow-lift aria-[current=page]:bg-tint";

function DesktopMenu({ section, open, onToggle, onClose }: { section: NavSection; open: boolean; onToggle: () => void; onClose: () => void }) {
  const pathname = usePathname();
  const panelId = useId();
  const active = isActive(pathname, section);
  return (
    <li className={`relative ${styles.navItem}`} data-open={open} data-active={active}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className={`relative flex min-h-11 items-center gap-1 rounded-control px-3 py-2 text-small font-bold transition-colors duration-150 hover:text-white ${open || active ? "text-white" : "text-fg-soft"}`}
      >
        {section.label}
        {active && <span className="sr-only">(current section)</span>}
        <ChevronDown aria-hidden className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        <span aria-hidden className={styles.navUnderline} />
      </button>
      <div
        id={panelId}
        data-open={open}
        className={`${styles.panel} absolute top-full z-50 mt-3 overflow-hidden rounded-card bg-[color-mix(in_srgb,var(--color-royal-800)_97%,transparent)] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.75)] ring-1 ring-line backdrop-blur-xl ${
          section.kind === "mega" ? "left-1/2 w-[min(880px,92vw)] -translate-x-1/2 p-6" : "left-0 w-80 p-3"
        }`}
      >
        {/* A brand glow in the panel's corner. */}
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,#3a4ac0_45%,transparent),transparent_70%)]" />
        {section.kind === "mega" ? (
          <>
            <div className="relative mb-4 flex items-baseline justify-between gap-4 border-b border-line pb-4">
              <p className="bg-[linear-gradient(90deg,#f0f0f2,#adb4e6_45%,#a6f2e4)] bg-clip-text font-bold text-transparent">One Company. Seven Specialized Verticals.</p>
              <Link href="/verticals" onClick={onClose} className="inline-flex items-center gap-1 text-small font-bold text-accent underline-offset-4 hover:underline">
                All verticals <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            </div>
            <ul className={`relative grid grid-cols-2 gap-1.5 lg:grid-cols-3 ${styles.stagger}`}>
              {section.links.map((l, i) => (
                <li key={l.href} style={{ "--i": i } as React.CSSProperties}>
                  <Link href={l.href} onClick={onClose} aria-current={pathname === l.href ? "page" : undefined} className={`${tileClass} items-start`}>
                    <Chip section={section} link={l} i={i} />
                    <span>
                      <span className="block font-bold text-fg">Sania {l.label}</span>
                      <span className="block text-caption text-fg-muted">{l.description}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <ul className={`relative grid gap-0.5 ${styles.stagger}`}>
            {section.links.map((l, i) => (
              <li key={l.href} style={{ "--i": i } as React.CSSProperties}>
                <Link href={l.href} onClick={onClose} aria-current={pathname === l.href ? "page" : undefined} className={tileClass}>
                  <Chip section={section} link={l} i={i} />
                  <span>
                    <span className="block text-small font-semibold text-fg">{l.label}</span>
                    {l.description && <span className="block text-caption text-fg-muted">{l.description}</span>}
                  </span>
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
  const [scrolled, setScrolled] = useState(false);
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
    // Clear glass over the background at the top; a tinted, blurred bar once the page moves.
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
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

  const solid = scrolled || openIndex !== null;
  return (
    <header
      className={`sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300 ${
        solid
          ? "border-line bg-[color-mix(in_srgb,var(--color-ink)_68%,transparent)] shadow-[0_12px_32px_-16px_rgb(0_0_0/0.8)] backdrop-blur-xl"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="container-brand flex h-16 items-center justify-between gap-4 md:h-[72px]">
        <Logo variant="white" height={34} />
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
          <Link href="/search" className="grid min-h-11 min-w-11 place-items-center rounded-control text-fg-soft transition-colors hover:bg-tint hover:text-white" aria-label="Search">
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
            className="grid min-h-11 min-w-11 place-items-center rounded-control text-fg transition-colors hover:bg-tint xl:hidden"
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
        className={`${styles.sheet} m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto bg-ink p-0 text-fg`}
      >
        <span aria-hidden className="pointer-events-none fixed -right-24 -top-24 size-80 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,#3a4ac0_50%,transparent),transparent_70%)]" />
        <span aria-hidden className="pointer-events-none fixed -bottom-32 -left-24 size-96 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,#19b194_28%,transparent),transparent_70%)]" />
        <div className="sticky top-0 z-10 flex h-[72px] items-center justify-between border-b border-line bg-ink px-4">
          <Logo variant="white" height={30} />
          <button type="button" onClick={() => setMobileOpen(false)} className="grid min-h-11 min-w-11 place-items-center rounded-control transition-colors hover:bg-tint">
            <X aria-hidden className="size-6" />
            <span className="sr-only">Close menu</span>
          </button>
        </div>
        <nav aria-label="Mobile" className={`relative px-4 pb-10 pt-2 ${styles.stagger}`}>
          {PRIMARY_NAV.map((section, si) => (
            <details key={section.label} className="group border-b border-line" open={isActive(pathname, section)} style={{ "--i": si } as React.CSSProperties}>
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between py-3 text-lead font-bold [&::-webkit-details-marker]:hidden">
                <span>{section.label}</span>
                <ChevronDown aria-hidden className="size-5 text-fg-muted transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <ul className="grid gap-1 pb-4">
                {section.links.map((l, i) => (
                  <li key={l.href}>
                    <Link href={l.href} aria-current={pathname === l.href ? "page" : undefined} className={`${tileClass} min-h-12`}>
                      <Chip section={section} link={l} i={i} size="sm" />
                      <span className="text-small font-semibold">{section.kind === "mega" ? `Sania ${l.label}` : l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          <div className="mt-8 grid gap-3" style={{ "--i": PRIMARY_NAV.length } as React.CSSProperties}>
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
