import Link from "next/link";
import { verticalAccents } from "@/config/brand";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import type { PublicPlatform } from "@/lib/public-data";
import { platformStatusLabel } from "@/config/platforms";

/**
 * Ecosystem hierarchy: parent company → seven verticals → four platforms → secure internal
 * operations. Built as nested HTML lists so it reads correctly to screen readers and reflows on
 * mobile. Verticals are business divisions — no legal subsidiary relationship is implied.
 */
export function EcosystemDiagram({ platforms }: { platforms: PublicPlatform[] }) {
  return (
    <div className="rounded-card bg-white p-6 shadow-card md:p-10">
      <ol className="space-y-6" aria-label="Sania ecosystem structure">
        <li>
          <div className="mx-auto max-w-md rounded-card bg-royal px-6 py-5 text-center text-white">
            <p className="text-caption font-bold uppercase tracking-[0.08em] text-royal-200">Parent company</p>
            <p className="text-h4 font-extrabold">Sania Job Bowl Pvt. Ltd.</p>
          </div>
          <div aria-hidden className="mx-auto h-6 w-0.5 bg-ink-200" />
          <p className="mb-3 text-center text-small font-bold text-ink-600">Seven specialized business verticals</p>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
            {VERTICAL_ORDER.map((k) => (
              <li key={k}>
                <Link href={`/verticals/${k}`} className="block h-full rounded-control border-t-4 bg-athens p-3 text-center text-caption font-bold hover:bg-royal-50 md:text-small" style={{ borderColor: verticalAccents[k].base }}>
                  {verticals[k].shortName}
                </Link>
              </li>
            ))}
          </ul>
        </li>
        <li>
          <div aria-hidden className="mx-auto h-6 w-0.5 bg-ink-200" />
          <p className="mb-3 text-center text-small font-bold text-ink-600">Four digital platforms</p>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {platforms.map((p) => (
              <li key={p.key} className="rounded-control bg-athens p-3 text-center">
                <Link href={`/platforms/${p.key}`} className="block text-small font-bold hover:text-royal">
                  {p.name.replace("Sania ", "")}
                </Link>
                <span className="text-caption text-ink-600">{platformStatusLabel[p.status]}</span>
              </li>
            ))}
          </ul>
        </li>
        <li>
          <div aria-hidden className="mx-auto h-6 w-0.5 bg-ink-200" />
          <div className="mx-auto max-w-xl rounded-card border-2 border-dashed border-ink-200 px-6 py-4 text-center">
            <p className="text-small font-bold">Secure internal operations</p>
            <p className="text-caption text-ink-600">One enquiry system, department routing, consent records and access controls shared by every vertical.</p>
          </div>
        </li>
      </ol>
    </div>
  );
}
