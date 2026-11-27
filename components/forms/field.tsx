import type { ReactNode } from "react";

export function inputClass(invalid: boolean): string {
  return `block w-full min-h-12 rounded-control border-2 bg-white px-4 py-2.5 text-body text-ink placeholder:text-ink-400 focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30 ${
    invalid ? "border-danger" : "border-ink-400"
  }`;
}

export function FieldShell({
  id,
  label,
  required,
  help,
  error,
  wide,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  help?: string;
  error?: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "md:col-span-2" : ""}>
      <label htmlFor={id} className="mb-1.5 block text-small font-bold">
        {label}
        {required && <span aria-hidden> *</span>}
        {!required && <span className="font-medium text-ink-600"> (optional)</span>}
      </label>
      {children}
      {help && (
        <p id={`${id}-help`} className="mt-1.5 text-caption text-ink-600">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-small font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
