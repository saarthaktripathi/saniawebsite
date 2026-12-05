"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Faq } from "@/content/types";

/** Accessible disclosure list (WAI-ARIA accordion pattern: buttons + regions). */
export function Accordion({ items, headingLevel = 3 }: { items: Faq[]; headingLevel?: 2 | 3 | 4 }) {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(null);
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  return (
    <div className="divide-y divide-line overflow-hidden rounded-card bg-surface shadow-card">
      {items.map((item, i) => {
        const expanded = open === i;
        const btnId = `${baseId}-b${i}`;
        const panelId = `${baseId}-p${i}`;
        return (
          <div key={item.q}>
            <H className="text-body font-bold">
              <button
                id={btnId}
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(expanded ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left hover:bg-surface-2/60 md:px-7"
              >
                <span>{item.q}</span>
                <ChevronDown aria-hidden className={`size-5 shrink-0 text-accent transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
            </H>
            <div id={panelId} role="region" aria-labelledby={btnId} hidden={!expanded} className="px-5 pb-6 text-small text-fg-soft md:px-7 md:text-body">
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
