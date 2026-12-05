import { Fragment } from "react";

/**
 * Hero h1 that rises word by word out of masks once on load (CSS only, `.enter-word` in
 * globals.css). The words stay real text in one heading; reduced motion shows it at rest.
 */
export function EnterHeading({ id, text, className = "text-h1" }: { id: string; text: string; className?: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <h1 id={id} className={className}>
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span className="enter-mask">
            <span className="enter-word" style={{ "--i": i } as React.CSSProperties}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </Fragment>
      ))}
    </h1>
  );
}
