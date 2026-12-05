import type { ReactNode } from "react";

/** One chapter of the homepage ecosystem journey; `stage` is the orb state it scrolls into. */
export function JourneyChapter({
  id,
  stage,
  eyebrow,
  title,
  intro,
  accent,
  children,
}: {
  id: string;
  stage: number;
  eyebrow: string;
  title: string;
  intro: ReactNode;
  /** Brand colours this chapter lends the flow-field background. */
  accent?: string[];
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      data-stage={stage}
      data-accent={accent?.join(",")}
      aria-labelledby={`${id}-heading`}
      // On phones the sticky stage covers the top of the screen, so anchors land below it.
      className="scroll-mt-[34svh] py-12 md:py-16 lg:col-span-6 lg:col-start-1 lg:flex lg:min-h-[88svh] lg:scroll-mt-0 lg:flex-col lg:justify-center lg:py-24"
    >
      <header className="mb-8 max-w-2xl" data-reveal>
        <p className="mb-3 text-caption font-bold uppercase tracking-[0.08em] text-accent">{eyebrow}</p>
        <h2 id={`${id}-heading`} className="text-h3 font-extrabold md:text-h2">
          {title}
        </h2>
        <div className="mt-4 text-body text-fg-muted md:text-lead">{intro}</div>
      </header>
      {children}
    </section>
  );
}
