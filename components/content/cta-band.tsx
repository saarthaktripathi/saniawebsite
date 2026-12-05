import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";

export function CtaBand({
  title,
  body,
  primary,
  secondary,
  children,
}: {
  title: string;
  body?: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby="cta-heading" className="bg-surface-2 py-14 md:py-20">
      <div className="container-brand">
        <div className="rounded-card bg-royal px-6 py-10 text-white md:px-12 md:py-14">
          <h2 id="cta-heading" className="max-w-3xl text-h3 font-extrabold text-white md:text-h2">
            {title}
          </h2>
          {body && <p className="mt-4 max-w-3xl text-body text-white/90 md:text-lead">{body}</p>}
          {children}
          <div className="mt-8 flex flex-wrap gap-3 max-sm:*:w-full">
            <ButtonLink href={primary.href} variant="inverse" size="lg">
              {primary.label}
            </ButtonLink>
            {secondary && (
              <ButtonLink href={secondary.href} size="lg" className="border-2 border-white bg-transparent text-white hover:bg-white hover:text-ink">
                {secondary.label}
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
