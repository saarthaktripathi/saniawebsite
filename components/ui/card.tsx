import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card bg-surface p-6 shadow-card md:p-8 ${className}`}>{children}</div>;
}

/** Whole-card link with a single accessible name (the title) and a visible affordance. */
export function LinkCard({
  href,
  title,
  body,
  meta,
  accent,
  cta = "Learn more",
  headingLevel = 3,
  media,
}: {
  href: string;
  title: string;
  body?: ReactNode;
  meta?: ReactNode;
  accent?: string;
  cta?: string;
  headingLevel?: 2 | 3 | 4;
  /** Decorative visual above the content, e.g. a vertical's generative art. */
  media?: ReactNode;
}) {
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  return (
    <div className="lift group relative flex h-full flex-col rounded-card bg-surface p-6 shadow-card hover:shadow-lg md:p-8">
      {media && (
        <div aria-hidden className="-mx-3 -mt-3 mb-5 h-36 overflow-hidden rounded-[calc(var(--radius-card)-0.5rem)] md:-mx-5 md:-mt-5">
          {media}
        </div>
      )}
      {accent && <span aria-hidden className="mb-5 block h-1.5 w-12 rounded-full" style={{ backgroundColor: accent }} />}
      {meta && <div className="mb-3">{meta}</div>}
      <H className="text-h4 font-bold">
        <Link href={href} className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none">
          {title}
        </Link>
      </H>
      {body && <div className="mt-3 flex-1 text-small text-fg-muted md:text-body">{body}</div>}
      <span aria-hidden className="mt-5 inline-flex items-center gap-1.5 text-small font-bold text-accent">
        {cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
      </span>
      {/* Focus ring for the stretched link */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-card ring-royal-500 group-has-[a:focus-visible]:ring-3" />
    </div>
  );
}
