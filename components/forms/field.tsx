import type { ReactNode } from "react";

export function inputClass(invalid: boolean): string {
  return `peer block w-full min-h-12 rounded-control border-2 bg-field px-4 py-2.5 text-body text-fg placeholder:text-fg-faint transition-[border-color,box-shadow,background-color] duration-150 ease-out hover:border-fg-subtle focus:border-royal focus:bg-tint focus:outline-none focus:ring-4 focus:ring-royal/15 ${
    invalid ? "border-danger field-shake" : "border-line-input"
  }`;
}

export function FieldShell({
  id,
  label,
  required,
  help,
  error,
  wide,
  valid,
  aside,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  help?: string;
  error?: string;
  wide?: boolean;
  /** Shows a drawn tick once the field holds a value that passes its check. */
  valid?: boolean;
  /** Small live note beside the label, e.g. a character count. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`group/field ${wide ? "md:col-span-2" : ""}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="block text-small font-bold transition-colors duration-150 group-focus-within/field:text-accent">
          {label}
          {required && <span aria-hidden> *</span>}
          {!required && <span className="font-medium text-fg-muted"> (optional)</span>}
        </label>
        {aside}
      </div>
      <div className="relative">
        {children}
        {valid && !error && (
          <svg aria-hidden viewBox="0 0 24 24" className="tick-draw pointer-events-none absolute right-3 top-3.5 size-5 text-success" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </div>
      {help && (
        <p id={`${id}-help`} className="mt-1.5 text-caption text-fg-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error mt-1.5 text-small font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
