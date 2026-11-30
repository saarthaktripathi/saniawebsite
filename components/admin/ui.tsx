import Link from "next/link";
import type { ReactNode } from "react";

export function AdminPage({ title, description, actions, children }: { title: string; description?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-h3 font-extrabold md:text-h2">{title}</h1>
          {description && <p className="mt-2 max-w-3xl text-small text-ink-600">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-card bg-white p-5 shadow-card md:p-6 ${className}`} aria-label={title}>
      {title && <h2 className="mb-4 text-h4 font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Metric({ label, value, href, tone = "default" }: { label: string; value: number | string; href?: string; tone?: "default" | "alert" }) {
  const body = (
    <>
      <p className="text-caption font-bold uppercase tracking-[0.06em] text-ink-600">{label}</p>
      <p className={`mt-2 text-h3 font-extrabold sm:text-h2 ${tone === "alert" ? "text-danger" : "text-ink"}`}>{value}</p>
    </>
  );
  return href ? (
    <Link href={href} className="block rounded-card bg-white p-4 shadow-card hover:ring-2 hover:ring-royal sm:p-5">
      {body}
    </Link>
  ) : (
    <div className="rounded-card bg-white p-4 shadow-card sm:p-5">{body}</div>
  );
}

export function DataTable({ caption, head, children, empty }: { caption: string; head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-card bg-white shadow-card" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full min-w-[720px] text-left text-small">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-ink-100 bg-athens/60">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-3 font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">{children}</tbody>
      </table>
      {empty && <p className="p-6 text-center text-small text-ink-600">No records match.</p>}
    </div>
  );
}

export function Td({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-top ${className}`}>{children}</td>;
}

export const inputCls = "block w-full min-h-10 rounded-control border-2 border-ink-400 bg-white px-3 py-2 text-small focus:border-royal focus:outline-none";
export const labelCls = "mb-1 block text-caption font-bold";

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

export function Pagination({ page, pages, makeHref }: { page: number; pages: number; makeHref: (p: number) => string }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-small">
      {page > 1 ? (
        <Link href={makeHref(page - 1)} className="font-bold text-royal underline">
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link href={makeHref(page + 1)} className="font-bold text-royal underline">
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export function fmtDate(d: Date | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(d);
}
