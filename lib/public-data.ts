import "server-only";
import { PLATFORM_ORDER, platformsMeta, type PlatformStatus } from "@/config/platforms";
import type { PlatformKey } from "@/content/types";
import { db } from "@/lib/database/client";
import { logger } from "@/lib/logging/logger";

/**
 * Read-only loaders for public pages. Each one fails safe: when the database is unavailable
 * (e.g. during a static build) it returns the most conservative truthful default — registry
 * seeds for platforms and *nothing* for contacts, social accounts, locations and offices, so the
 * site never shows unverified details.
 */

function dbConfigured(): boolean {
  // Never query during `next build`: hosts such as Render may not expose the database to the build
  // step, and every page would wait on connection timeouts. Pages are prerendered with the safe
  // defaults and pick up live data on the first ISR revalidation after start-up.
  if (process.env.NEXT_PHASE === "phase-production-build") return false;
  return Boolean(process.env.DATABASE_URL);
}

async function safe<T>(label: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  if (!dbConfigured()) return fallback;
  try {
    return await fn();
  } catch (err) {
    logger.warn("public_data.fallback", { action: label, err });
    return fallback;
  }
}

export interface PublicPlatform {
  key: PlatformKey;
  name: string;
  audience: string;
  description: string;
  status: PlatformStatus;
  /** Present only when LIVE and the URL is verified (V3-044). */
  launchUrl: string | null;
  releaseNote: string | null;
}

export async function getPlatforms(): Promise<PublicPlatform[]> {
  const defaults: PublicPlatform[] = PLATFORM_ORDER.map((k) => ({
    key: k,
    name: platformsMeta[k].name,
    audience: platformsMeta[k].audience,
    description: platformsMeta[k].description,
    status: platformsMeta[k].defaultStatus,
    launchUrl: null,
    releaseNote: null,
  }));
  return safe("platforms", defaults, async () => {
    const rows = await db.platformRegistry.findMany();
    return defaults.map((d) => {
      const r = rows.find((x) => x.key === d.key);
      if (!r) return d;
      const launchable = r.status === "LIVE" && r.urlVerified && !!r.verifiedUrl && /^https:\/\//.test(r.verifiedUrl);
      return { ...d, status: r.status, launchUrl: launchable ? r.verifiedUrl : null, releaseNote: r.releaseNote };
    });
  });
}

export async function getPlatform(key: PlatformKey): Promise<PublicPlatform> {
  const all = await getPlatforms();
  return all.find((p) => p.key === key)!;
}

export interface PublicSocial {
  platform: string;
  label: string;
  url: string;
}

export async function getSocialAccounts(scope: string): Promise<PublicSocial[]> {
  return safe("social", [], async () =>
    db.socialAccount.findMany({
      where: { scope, verified: true, published: true },
      select: { platform: true, label: true, url: true },
      orderBy: { platform: "asc" },
    }),
  );
}

export interface PublicContact {
  id: string;
  label: string;
  channel: "PHONE" | "EMAIL" | "WHATSAPP" | "CALLBACK";
  value: string;
  hours: string | null;
  coverage: string | null;
  departmentKey: string | null;
  verticalKey: string | null;
}

export async function getContacts(filter: { departmentKey?: string; verticalKey?: string } = {}): Promise<PublicContact[]> {
  return safe("contacts", [], async () =>
    db.contactDirectoryEntry.findMany({
      where: { verified: true, published: true, ...filter },
      select: { id: true, label: true, channel: true, value: true, hours: true, coverage: true, departmentKey: true, verticalKey: true },
      orderBy: [{ departmentKey: "asc" }, { label: "asc" }],
    }),
  );
}

export interface PublicCity {
  slug: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  coverageType: string;
  indexable: boolean;
  localContent: string | null;
  verticals: { verticalKey: string; availability: string; localContent: string | null }[];
}

const CITY_SELECT = {
  slug: true,
  city: true,
  state: true,
  latitude: true,
  longitude: true,
  coverageType: true,
  indexable: true,
  localContent: true,
  verticals: { where: { verified: true }, select: { verticalKey: true, availability: true, localContent: true } },
} as const;

function cityIsLive(now = new Date()) {
  return {
    verification: "VERIFIED" as const,
    published: true,
    OR: [{ effectiveFrom: null }, { effectiveFrom: { lte: now } }],
    AND: [{ OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] }],
  };
}

/** Only VERIFIED + published cities within their effective dates (V3-027, QA-008, QA-010). */
export async function getVerifiedCities(): Promise<PublicCity[]> {
  return safe("cities", [], async () => db.serviceLocation.findMany({ where: cityIsLive(), select: CITY_SELECT, orderBy: { city: "asc" } }));
}

export async function getVerifiedCity(slug: string): Promise<PublicCity | null> {
  return safe("city", null, async () => db.serviceLocation.findFirst({ where: { slug, ...cityIsLive() }, select: CITY_SELECT }));
}

export interface PublicOffice {
  slug: string;
  kind: string;
  name: string;
  operatorName: string | null;
  addressLines: string[];
  postalCode: string | null;
  hours: string | null;
  phone: string | null;
  email: string | null;
  services: string[];
  city: string;
  state: string;
}

const OFFICE_SELECT = {
  slug: true,
  kind: true,
  name: true,
  operatorName: true,
  addressLines: true,
  postalCode: true,
  hours: true,
  phone: true,
  email: true,
  services: true,
  location: { select: { city: true, state: true } },
} as const;

type OfficeRow = Omit<PublicOffice, "city" | "state"> & { location: { city: string; state: string } };
const flattenOffice = (o: OfficeRow): PublicOffice => ({ ...o, city: o.location.city, state: o.location.state });

/** Corporate offices and Job Mitra hubs are queried separately so they are never conflated (QA-009). */
export async function getOffices(kind: "corporate" | "hub"): Promise<PublicOffice[]> {
  const kinds = kind === "hub" ? (["JOB_MITRA_HUB"] as const) : (["REGISTERED_OFFICE", "CORPORATE_OFFICE", "BRANCH_OFFICE"] as const);
  return safe("offices", [], async () => {
    const rows = await db.office.findMany({
      where: {
        kind: { in: [...kinds] },
        verification: "VERIFIED",
        published: true,
        location: { verification: { not: "SUSPENDED" } },
        ...(kind === "hub" ? { partnership: { status: "ACTIVE" } } : {}),
      },
      select: OFFICE_SELECT,
      orderBy: { name: "asc" },
    });
    return rows.map(flattenOffice);
  });
}

export async function getOffice(kind: "corporate" | "hub", slug: string): Promise<PublicOffice | null> {
  const all = await getOffices(kind);
  return all.find((o) => o.slug === slug) ?? null;
}

export interface ContentOverride {
  title?: string;
  lead?: string;
  metaTitle?: string;
  metaDescription?: string;
}

export async function getContentOverride(path: string): Promise<ContentOverride> {
  return safe("content_override", {}, async () => {
    const row = await db.contentPage.findUnique({ where: { path }, select: { published: true } });
    return (row?.published as ContentOverride | null) ?? {};
  });
}

export async function getPublishedFaqs(scope: string): Promise<{ q: string; a: string }[]> {
  return safe("faqs", [], async () => {
    const rows = await db.faq.findMany({
      where: { scope, status: "PUBLISHED" },
      orderBy: { sortOrder: "asc" },
      select: { question: true, answer: true },
    });
    return rows.map((r) => ({ q: r.question, a: r.answer }));
  });
}

export interface PublicPost {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  authorName: string;
  sources: { label: string; url: string }[];
  publishedAt: Date;
}

export async function getPublishedPosts(limit = 50): Promise<PublicPost[]> {
  return safe("posts", [], async () => {
    const rows = await db.blogPost.findMany({
      where: { status: "PUBLISHED", publishedAt: { not: null, lte: new Date() } },
      orderBy: { publishedAt: "desc" },
      take: limit,
      select: { slug: true, title: true, excerpt: true, body: true, authorName: true, sources: true, publishedAt: true },
    });
    return rows.map((r) => ({ ...r, sources: (r.sources as PublicPost["sources"] | null) ?? [], publishedAt: r.publishedAt! }));
  });
}

export async function getPublishedPost(slug: string): Promise<PublicPost | null> {
  const posts = await getPublishedPosts(200);
  return posts.find((p) => p.slug === slug) ?? null;
}
