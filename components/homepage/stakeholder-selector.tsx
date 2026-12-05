"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";
import { AUDIENCES } from "@/config/audiences";
import { buttonClass } from "@/components/ui/button";

export interface PlatformStatusLite {
  key: string;
  name: string;
  statusLabel: string;
  route: string;
  /** Present only for LIVE platforms with a verified URL. */
  launchUrl: string | null;
}

/**
 * "I am a…" selector. Implemented as an ARIA radio group (one choice drives one result panel),
 * fully keyboard operable and usable on touch at every width.
 */
export function StakeholderSelector({ platforms }: { platforms: PlatformStatusLite[] }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const a = AUDIENCES[active]!;
  const platform = a.platform ? platforms.find((p) => p.key === a.platform) : undefined;

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = AUDIENCES.length;
    let next = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    else return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div role="radiogroup" aria-label="I am a…" className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:col-span-4 lg:grid-cols-1">
        {AUDIENCES.map((aud, i) => (
          <button
            key={aud.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active === i}
            aria-controls={`${id}-panel`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`min-h-12 rounded-control px-4 py-3 text-left text-small font-bold transition-colors md:text-body ${
              active === i ? "bg-royal text-white" : "bg-surface text-fg shadow-card hover:bg-tint"
            }`}
          >
            {aud.label}
          </button>
        ))}
      </div>
      <div id={`${id}-panel`} aria-live="polite" className="rounded-card bg-surface p-6 shadow-card md:p-8 lg:col-span-8">
        <p className="text-caption font-bold uppercase tracking-[0.08em] text-accent">For {a.label.toLowerCase()}s</p>
        <h3 className="mt-2 text-h3 font-extrabold">{a.heading}</h3>
        <p className="mt-3 text-body text-fg-muted">{a.summary}</p>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {a.destinations.map((d) => (
            <li key={d.href}>
              <Link href={d.href} className="group flex h-full items-start justify-between gap-3 rounded-control bg-surface-2 p-4 hover:bg-tint">
                <span>
                  <span className="block font-bold">{d.label}</span>
                  <span className="block text-caption text-fg-muted">{d.note}</span>
                </span>
                <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link href={a.primary.href} className={buttonClass("primary", "md")}>
            {a.primary.label}
          </Link>
          {platform &&
            (platform.launchUrl ? (
              <a href={platform.launchUrl} rel="noopener noreferrer" target="_blank" className="text-small font-bold text-accent underline underline-offset-4">
                Open {platform.name}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <p className="text-caption text-fg-muted">
                <Link href={platform.route} className="font-bold text-accent underline underline-offset-4">
                  {platform.name}
                </Link>{" "}
                — {platform.statusLabel}. Not yet available for sign-in.
              </p>
            ))}
        </div>
      </div>
    </div>
  );
}
