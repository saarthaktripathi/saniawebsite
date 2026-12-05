import type { ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`container-brand ${className}`}>{children}</div>;
}

type Tone = "default" | "white" | "royal" | "ink";

// On the dark site "default" lets the flow-field background show through and "white" is a
// translucent Sapphire band; royal and ink stay solid brand blocks.
const tones: Record<Tone, string> = {
  default: "bg-transparent text-fg",
  white: "bg-surface-2 text-fg",
  royal: "bg-[linear-gradient(135deg,var(--color-royal)_0%,var(--color-royal-800)_100%)] text-white [&_h2]:text-white [&_h3]:text-white",
  ink: "bg-ink text-white [&_h2]:text-white [&_h3]:text-white",
};

export function Section({
  id,
  eyebrow,
  title,
  intro,
  tone = "default",
  children,
  className = "",
  headingLevel = 2,
  accent,
}: {
  id?: string;
  eyebrow?: string;
  title?: string;
  intro?: ReactNode;
  tone?: Tone;
  children?: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
  /** Brand colours for this area: they tint the flow-field background and light a glow behind the heading. */
  accent?: string[];
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      data-accent={accent?.join(",")}
      className={`relative isolate overflow-hidden ${tones[tone]} py-14 md:py-20 ${className}`}
    >
      {accent?.[0] && (
        <div
          aria-hidden
          className="pointer-events-none absolute -left-40 -top-40 -z-10 size-[36rem] rounded-full opacity-40 blur-3xl"
          style={{ background: `radial-gradient(circle, ${accent[0]}, transparent 65%)` }}
        />
      )}
      <div className="container-brand">
        {(eyebrow || title || intro) && (
          <header className="mb-8 max-w-3xl md:mb-12" data-reveal>
            {eyebrow && (
              <p className={`mb-3 text-caption font-bold uppercase tracking-[0.08em] ${tone === "royal" || tone === "ink" ? "text-royal-200" : "text-accent"}`}>
                {eyebrow}
              </p>
            )}
            {title && (
              <Heading id={headingId} className="text-h3 font-extrabold md:text-h2">
                {title}
              </Heading>
            )}
            {intro && <div className={`mt-4 text-body md:text-lead ${tone === "royal" || tone === "ink" ? "text-white/90" : "text-fg-muted"}`}>{intro}</div>}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}
