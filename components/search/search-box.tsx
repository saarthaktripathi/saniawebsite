"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { SearchEntry } from "@/lib/search-index";
import { inputClass } from "@/components/forms/field";
import { Badge } from "@/components/ui/badge";

function score(e: SearchEntry, terms: string[]): number {
  const title = e.title.toLowerCase();
  const text = e.text.toLowerCase();
  let s = 0;
  for (const t of terms) {
    if (title.includes(t)) s += title.startsWith(t) ? 6 : 4;
    else if (text.includes(t)) s += 1;
    else return 0; // every term must match somewhere
  }
  return s + (e.type === "Service" ? 2 : e.type === "Guide" ? 1 : 0);
}

const TYPES = ["All", "Service", "Guide", "FAQ", "Partnership", "Platform", "Company", "Form", "Legal"] as const;

export function SearchBox({ index }: { index: SearchEntry[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number]>("All");

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL
    if (initial) setQ(initial.slice(0, 100));
  }, []);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
    if (!terms.length) return [];
    return index
      .filter((e) => type === "All" || e.type === type)
      .map((e) => ({ e, s: score(e, terms) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((r) => r.e);
  }, [q, type, index]);

  return (
    <div>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="grid gap-4 rounded-card bg-surface p-6 shadow-card md:grid-cols-12 md:items-end md:p-8">
        <div className="md:col-span-8">
          <label htmlFor="site-search" className="mb-1.5 block text-small font-bold">
            Search services, guides and FAQs
          </label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-fg-subtle" />
            <input id="site-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. payroll, internships, franchise" className={`${inputClass(false)} pl-10`} />
          </div>
        </div>
        <div className="md:col-span-4">
          <label htmlFor="search-type" className="mb-1.5 block text-small font-bold">
            Filter by type
          </label>
          <select id="search-type" value={type} onChange={(e) => setType(e.target.value as (typeof TYPES)[number])} className={inputClass(false)}>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </form>
      <p role="status" aria-live="polite" className="mt-6 text-small font-bold text-fg-soft">
        {q.trim().length > 1 ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Type at least two characters to search."}
      </p>
      <ul className="mt-4 space-y-3">
        {results.map((r) => (
          <li key={`${r.href}-${r.title}`}>
            <Link href={r.href} className="block rounded-card bg-surface p-5 shadow-card hover:shadow-lg">
              <Badge tone="info">{r.type}</Badge>
              <span className="mt-2 block text-h4 font-bold">{r.title}</span>
              <span className="mt-1 block text-small text-fg-muted">{r.text.slice(0, 180)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {q.trim().length > 1 && results.length === 0 && (
        <div className="mt-4 rounded-card bg-surface p-6 shadow-card">
          <p className="font-bold">No matching pages.</p>
          <p className="mt-1 text-small text-fg-soft">
            Try a different word, use the{" "}
            <Link href="/find-your-sania-solution" className="font-bold text-accent underline">
              solution finder
            </Link>
            , or{" "}
            <Link href="/enquiry/general" className="font-bold text-accent underline">
              send a general enquiry
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
