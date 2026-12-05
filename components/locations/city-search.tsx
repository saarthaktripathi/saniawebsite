"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LocateFixed, Search } from "lucide-react";
import { inputClass } from "@/components/forms/field";
import { Button } from "@/components/ui/button";

export interface CityOption {
  slug: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  verticalCount: number;
}

/** Great-circle distance in km (haversine). */
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLon - aLon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

const NEAREST_LIMIT_KM = 60;

type GeoState = { kind: "idle" } | { kind: "locating" } | { kind: "denied" } | { kind: "unavailable" } | { kind: "none-nearby" } | { kind: "found"; slug: string; km: number };

/**
 * City finder. Manual search is the primary path; device location is optional, requested only
 * on click, and processed entirely in the browser — coordinates are compared against listed
 * city centres locally and are never sent to Sania or stored (LG-06, QA-007, QA-027).
 */
export function CitySearch({ cities }: { cities: CityOption[] }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [geo, setGeo] = useState<GeoState>({ kind: "idle" });
  const states = useMemo(() => Array.from(new Set(cities.map((c) => c.state))).sort(), [cities]);
  const q = query.trim().toLowerCase();
  const results = cities.filter((c) => (!state || c.state === state) && (!q || c.city.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)));

  function locate() {
    if (!("geolocation" in navigator)) {
      setGeo({ kind: "unavailable" });
      return;
    }
    setGeo({ kind: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        let best: { slug: string; km: number } | null = null;
        for (const c of cities) {
          if (c.latitude == null || c.longitude == null) continue;
          const km = distanceKm(latitude, longitude, c.latitude, c.longitude);
          if (!best || km < best.km) best = { slug: c.slug, km };
        }
        // Coordinates go out of scope here; only the matched city slug is kept.
        setGeo(best && best.km <= NEAREST_LIMIT_KM ? { kind: "found", ...best } : { kind: "none-nearby" });
      },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? { kind: "denied" } : { kind: "unavailable" }),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  }

  const found = geo.kind === "found" ? cities.find((c) => c.slug === geo.slug) : undefined;

  return (
    <div className="rounded-card bg-surface p-6 shadow-card md:p-8">
      <form role="search" aria-label="Find Sania services by city" onSubmit={(e) => e.preventDefault()} className="grid gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-6">
          <label htmlFor="city-q" className="mb-1.5 block text-small font-bold">
            City name
          </label>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-fg-subtle" />
            <input id="city-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Bengaluru" autoComplete="address-level2" className={`${inputClass(false)} pl-10`} />
          </div>
        </div>
        <div className="md:col-span-3">
          <label htmlFor="city-state" className="mb-1.5 block text-small font-bold">
            State
          </label>
          <select id="city-state" value={state} onChange={(e) => setState(e.target.value)} className={inputClass(false)}>
            <option value="">All states</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <Button type="button" variant="secondary" onClick={locate} className="w-full" disabled={geo.kind === "locating" || cities.length === 0}>
            <LocateFixed aria-hidden className="size-5" />
            {geo.kind === "locating" ? "Locating…" : "Use my location"}
          </Button>
        </div>
      </form>
      <p className="mt-3 text-caption text-fg-muted">
        Using your location is optional. It is processed only on your device to find the nearest listed city and is not sent to or stored by Sania.{" "}
        <Link href="/privacy/location" className="font-bold text-accent underline">
          Location privacy
        </Link>
      </p>

      <div aria-live="polite" className="mt-4 text-small">
        {geo.kind === "denied" && <p className="rounded-control bg-surface-2 p-3">Location permission was not granted. You can still search by city name or state above.</p>}
        {geo.kind === "unavailable" && <p className="rounded-control bg-surface-2 p-3">Your location could not be determined. Please search by city name instead.</p>}
        {geo.kind === "none-nearby" && <p className="rounded-control bg-surface-2 p-3">There is no verified Sania location near you yet. Please send an enquiry and the team will confirm what is available.</p>}
        {found && (
          <p className="rounded-control bg-success-bg p-3">
            Nearest listed city:{" "}
            <Link href={`/locations/${found.slug}`} className="font-bold text-accent underline">
              {found.city}, {found.state}
            </Link>
          </p>
        )}
      </div>

      <h2 className="mt-8 text-h4 font-bold">
        {results.length} verified {results.length === 1 ? "city" : "cities"}
        {q || state ? " matching your search" : ""}
      </h2>
      {results.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((c) => (
            <li key={c.slug}>
              <Link href={`/locations/${c.slug}`} className="block rounded-control bg-surface-2 p-4 hover:bg-tint">
                <span className="block font-bold">{c.city}</span>
                <span className="text-caption text-fg-muted">
                  {c.state} · {c.verticalCount} verified {c.verticalCount === 1 ? "service" : "services"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-control border-l-4 border-royal bg-surface-2 p-5">
          <p className="font-bold">{cities.length === 0 ? "No cities have been verified for publication yet." : `No verified Sania service is listed for “${query || state}”.`}</p>
          <p className="mt-1 text-small text-fg-soft">
            This does not necessarily mean a service is unavailable — it means Sania has not yet verified and published it. Tell us where you need support and the team will confirm.
          </p>
          <div className="mt-4 flex flex-wrap gap-4 text-small font-bold">
            <Link href="/enquiry/general" className="text-accent underline">
              Send a general enquiry
            </Link>
            <Link href="/enquiry/talent-solutions" className="text-accent underline">
              Submit a hiring requirement
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
