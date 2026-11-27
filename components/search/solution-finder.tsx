"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AUDIENCES } from "@/config/audiences";
import { Button, buttonClass } from "@/components/ui/button";

/** Two-step guided finder: who you are → what you need → destination (PG-024). */
export function SolutionFinder() {
  const [audience, setAudience] = useState<string>("");
  const [dest, setDest] = useState<string>("");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const a = AUDIENCES.find((x) => x.key === audience);
  const options = a ? [a.primary, ...a.destinations.map((d) => ({ label: d.label, href: d.href }))] : [];
  const chosen = options.find((o) => o.href === dest);

  function go(next: 1 | 2 | 3) {
    setStep(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return (
    <div className="rounded-card bg-white p-6 shadow-card md:p-10">
      <p className="text-caption font-bold uppercase tracking-[0.08em] text-ink-600">Step {step} of 3</p>
      {step === 1 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (audience) go(2);
          }}
        >
          <fieldset>
            <legend>
              <h2 ref={heading} tabIndex={-1} className="text-h3 font-extrabold focus:outline-none">
                Who are you?
              </h2>
            </legend>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {AUDIENCES.map((x) => (
                <label key={x.key} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 p-4 font-bold ${audience === x.key ? "border-royal bg-royal-50" : "border-ink-100"}`}>
                  <input type="radio" name="audience" value={x.key} checked={audience === x.key} onChange={() => setAudience(x.key)} className="size-5 accent-royal" />
                  {x.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" className="mt-6" disabled={!audience}>
            Continue
          </Button>
        </form>
      )}
      {step === 2 && a && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (dest) go(3);
          }}
        >
          <fieldset>
            <legend>
              <h2 ref={heading} tabIndex={-1} className="text-h3 font-extrabold focus:outline-none">
                What would you like to do?
              </h2>
            </legend>
            <div className="mt-6 grid gap-3 md:grid-cols-2">
              {options.map((o) => (
                <label key={o.href} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-control border-2 p-4 font-semibold ${dest === o.href ? "border-royal bg-royal-50" : "border-ink-100"}`}>
                  <input type="radio" name="destination" value={o.href} checked={dest === o.href} onChange={() => setDest(o.href)} className="size-5 accent-royal" />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-6 flex gap-3">
            <Button type="button" variant="secondary" onClick={() => go(1)}>
              Back
            </Button>
            <Button type="submit" disabled={!dest}>
              Show my result
            </Button>
          </div>
        </form>
      )}
      {step === 3 && a && chosen && (
        <div>
          <h2 ref={heading} tabIndex={-1} className="text-h3 font-extrabold focus:outline-none">
            Your recommended next step
          </h2>
          <p className="mt-3 text-body text-ink-600">{a.summary}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={chosen.href} className={buttonClass("primary", "lg")}>
              {chosen.label}
            </Link>
            <Button type="button" variant="secondary" size="lg" onClick={() => go(1)}>
              Start again
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
