"use client";

import { useEffect, useRef, useState } from "react";
import type { Step } from "@/content/types";

/**
 * Ordered steps on a track that fills as the section scrolls through the viewport; each step
 * lights up once the fill reaches it. A semantic <ol> that reads in full without script and
 * rests fully lit under reduced motion. Vertical on phones, horizontal from `lg`.
 */
export function StepsTimeline({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the list's top reaches 80% of the viewport, 1 when its bottom reaches 60%.
      const p = (vh * 0.8 - r.top) / (r.height + vh * 0.2);
      setProgress(Math.min(1, Math.max(0, p)));
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const n = steps.length;
  return (
    <ol ref={ref} className="relative grid gap-8 pl-14 lg:grid-cols-4 lg:gap-6 lg:pl-0 lg:pt-16" style={{ "--p": progress } as React.CSSProperties}>
      {/* Track and fill: vertical on phones, horizontal from lg. */}
      <span aria-hidden className="absolute bottom-6 left-[19px] top-2 w-0.5 rounded-full bg-surface/20 lg:bottom-auto lg:left-5 lg:right-[calc((100%-72px)/4-20px)] lg:top-[19px] lg:h-0.5 lg:w-auto" />
      <span
        aria-hidden
        className="absolute bottom-6 left-[19px] top-2 w-0.5 origin-top scale-y-[var(--p)] rounded-full bg-atlantis transition-transform duration-150 ease-out lg:bottom-auto lg:left-5 lg:right-[calc((100%-72px)/4-20px)] lg:top-[19px] lg:h-0.5 lg:w-auto lg:origin-left lg:scale-x-[var(--p)] lg:scale-y-100"
      />
      {steps.map((s, i) => {
        const lit = progress >= (n === 1 ? 0 : i / (n - 1)) - 0.02;
        return (
          <li key={s.title} className="relative">
            <span
              aria-hidden
              className={`absolute -left-14 top-0 grid size-10 place-items-center rounded-full text-small font-extrabold transition-[background-color,color,transform] duration-300 lg:-top-16 lg:left-0 ${
                lit ? "scale-100 bg-atlantis text-ink" : "scale-90 bg-royal-700 text-white ring-2 ring-white/30"
              }`}
            >
              {i + 1}
            </span>
            <div className={`rounded-card p-6 transition-[background-color,transform] duration-500 ${lit ? "translate-y-0 bg-surface/12" : "translate-y-2 bg-surface/5"}`}>
              <h3 className="text-h4 font-bold text-white">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
              </h3>
              <p className="mt-2 text-small text-white/85 md:text-body">{s.body}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
