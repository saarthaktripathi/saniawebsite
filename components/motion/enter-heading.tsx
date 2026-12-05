import { Fragment } from "react";

/**
 * Hero h1 that rises word by word out of masks once on load (CSS only, `.enter-word` in
 * globals.css). The words stay real text in one heading; reduced motion shows it at rest.
 */
export function EnterHeading({ id, text, className = "text-h1", accentFrom }: { id: string; text: string; className?: string; accentFrom?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  // With accentFrom, every word after the first one ending in that mark is drawn in the gradient.
  const cut = accentFrom ? words.findIndex((w) => w.endsWith(accentFrom)) + 1 : 0;
  return (
    <h1 id={id} className={className}>
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span className="enter-mask">
            <span className={`enter-word ${cut > 0 && i >= cut ? "text-gradient" : ""}`} style={{ "--i": i } as React.CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </h1>
  );
}
