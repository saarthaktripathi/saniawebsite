import type { ReactNode } from "react";

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`container-brand ${className}`}>{children}</div>;
}

type Tone = "default" | "white" | "royal" | "ink";

const tones: Record<Tone, string> = {
  default: "bg-athens text-ink",
  white: "bg-white text-ink",
  royal: "bg-royal text-white [&_h2]:text-white [&_h3]:text-white",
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
}: {
  id?: string;
  eyebrow?: string;
  title?: string;
  intro?: ReactNode;
  tone?: Tone;
  children?: ReactNode;
  className?: string;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section id={id} aria-labelledby={title ? headingId : undefined} className={`${tones[tone]} py-14 md:py-20 ${className}`}>
      <div className="container-brand">
        {(eyebrow || title || intro) && (
          <header className="mb-8 max-w-3xl md:mb-12" data-reveal>
            {eyebrow && (
              <p className={`mb-3 text-caption font-bold uppercase tracking-[0.08em] ${tone === "royal" || tone === "ink" ? "text-royal-200" : "text-royal"}`}>
                {eyebrow}
              </p>
            )}
            {title && (
              <Heading id={headingId} className="text-h3 font-extrabold md:text-h2">
                {title}
              </Heading>
            )}
            {intro && <div className={`mt-4 text-body md:text-lead ${tone === "royal" || tone === "ink" ? "text-white/90" : "text-ink-600"}`}>{intro}</div>}
          </header>
        )}
        {children}
      </div>
    </section>
  );
}
