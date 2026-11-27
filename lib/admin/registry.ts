"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/validation/common";
import { logger } from "@/lib/logging/logger";
import { VERTICAL_ORDER } from "@/config/verticals";

/**
 * Registry changes follow a two-step rule: any edit returns a record to NOT_VERIFIED and
 * unpublished; only holders of the matching *.verify permission can verify, publish or suspend
 * it (QA-010: suspending a location updates the public listing on the next revalidation).
 */

const opt = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === "" || v === null ? undefined : v), s.optional());
const httpsUrl = z.url({ protocol: /^https$/ }).max(500);

function refreshPublic(paths: string[]) {
  for (const p of paths) revalidatePath(p);
  revalidatePath("/", "layout");
}

async function guarded(fn: () => Promise<void>, ok: string): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true, message: ok };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, message: err.issues[0]?.message ?? "Invalid values." };
    if ((err as { code?: string }).code === "P2002") return { ok: false, message: "That slug or record already exists." };
    logger.error("admin.registry_failed", { err });
    return { ok: false, message: "The change could not be saved." };
  }
}

// ---- Locations -------------------------------------------------------------

const citySchema = z.object({
  id: opt(z.uuid()),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  latitude: opt(z.coerce.number().min(-90).max(90)),
  longitude: opt(z.coerce.number().min(-180).max(180)),
  coverageType: z.enum(["SERVICE_AREA", "PARTNER_HUB_AREA", "NO_CLAIM"]),
  localContent: opt(z.string().trim().max(3000)),
  indexable: z.enum(["on"]).optional(),
  evidenceUrl: opt(httpsUrl),
  notes: opt(z.string().max(2000)),
  effectiveFrom: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  effectiveTo: opt(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
});

export async function saveCity(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.locations.edit");
  return guarded(async () => {
    const d = citySchema.parse(Object.fromEntries(fd));
    const data = {
      city: d.city,
      state: d.state,
      latitude: d.latitude ?? null,
      longitude: d.longitude ?? null,
      coverageType: d.coverageType,
      localContent: d.localContent ?? null,
      indexable: d.indexable === "on",
      evidenceUrl: d.evidenceUrl ?? null,
      notes: d.notes ?? null,
      effectiveFrom: d.effectiveFrom ? new Date(d.effectiveFrom) : null,
      effectiveTo: d.effectiveTo ? new Date(d.effectiveTo) : null,
      verification: "NOT_VERIFIED" as const,
      published: false,
      verifiedById: null,
      verifiedAt: null,
    };
    const row = d.id
      ? await db.serviceLocation.update({ where: { id: d.id }, data })
      : await db.serviceLocation.create({ data: { ...data, slug: slugify(d.city) } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: d.id ? "location.update" : "location.create", targetType: "location", targetId: row.id });
    refreshPublic(["/locations", `/locations/${row.slug}`]);
  }, "Location saved. It must be verified before it can be published.");
}

export async function verifyCity(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.locations.verify");
  return guarded(async () => {
    const { id, op } = z.object({ id: z.uuid(), op: z.enum(["publish", "suspend", "unpublish"]) }).parse(Object.fromEntries(fd));
    const loc = await db.serviceLocation.findUniqueOrThrow({ where: { id } });
    if (op === "publish" && !loc.evidenceUrl) throw new z.ZodError([{ code: "custom", path: ["evidenceUrl"], message: "Add an evidence link before verifying (workbook: evidence required)." }]);
    await db.serviceLocation.update({
      where: { id },
      data:
        op === "publish"
          ? { verification: "VERIFIED", published: true, verifiedById: actor.id, verifiedAt: new Date() }
          : op === "suspend"
            ? { verification: "SUSPENDED", published: false }
            : { published: false },
    });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: `location.${op}`, targetType: "location", targetId: id });
    refreshPublic(["/locations", `/locations/${loc.slug}`, "/offices", "/job-mitra/locations"]);
  }, "Location status updated.");
}

export async function saveCityVertical(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.locations.edit");
  return guarded(async () => {
    const d = z
      .object({
        locationId: z.uuid(),
        verticalKey: z.enum(VERTICAL_ORDER as [string, ...string[]]),
        availability: z.enum(["AVAILABLE", "LIMITED", "UNAVAILABLE"]),
        localContent: opt(z.string().trim().max(3000)),
        verified: z.enum(["on"]).optional(),
      })
      .parse(Object.fromEntries(fd));
    const canVerify = actor.permissions.has("registry.locations.verify");
    const verified = canVerify && d.verified === "on";
    await db.serviceLocationVertical.upsert({
      where: { locationId_verticalKey: { locationId: d.locationId, verticalKey: d.verticalKey } },
      create: { locationId: d.locationId, verticalKey: d.verticalKey, availability: d.availability, localContent: d.localContent ?? null, verified, verifiedById: verified ? actor.id : null, verifiedAt: verified ? new Date() : null },
      update: { availability: d.availability, localContent: d.localContent ?? null, verified, verifiedById: verified ? actor.id : null, verifiedAt: verified ? new Date() : null },
    });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "location.vertical", targetType: "location", targetId: d.locationId, metadata: { vertical: d.verticalKey, availability: d.availability, verified } });
    const loc = await db.serviceLocation.findUnique({ where: { id: d.locationId }, select: { slug: true } });
    refreshPublic(["/locations", `/locations/${loc?.slug}`]);
  }, "Service availability saved.");
}

const officeSchema = z.object({
  id: opt(z.uuid()),
  kind: z.enum(["REGISTERED_OFFICE", "CORPORATE_OFFICE", "BRANCH_OFFICE", "JOB_MITRA_HUB"]),
  name: z.string().trim().min(2).max(160),
  locationId: z.uuid(),
  operatorName: opt(z.string().trim().max(160)),
  addressLines: z.string().trim().min(5).max(500),
  postalCode: opt(z.string().regex(/^\d{6}$/, "Use a 6-digit PIN code.")),
  hours: opt(z.string().max(200)),
  phone: opt(z.string().max(30)),
  email: opt(z.email().max(254)),
  services: opt(z.string().max(1000)),
  evidenceUrl: opt(httpsUrl),
});

export async function saveOffice(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.locations.edit");
  return guarded(async () => {
    const d = officeSchema.parse(Object.fromEntries(fd));
    if (d.kind === "JOB_MITRA_HUB" && !d.operatorName) throw new z.ZodError([{ code: "custom", path: ["operatorName"], message: "A Job Mitra hub must name its independent operator." }]);
    const data = {
      kind: d.kind,
      name: d.name,
      locationId: d.locationId,
      operatorName: d.operatorName ?? null,
      addressLines: d.addressLines.split(/\n+/).map((l) => l.trim()).filter(Boolean),
      postalCode: d.postalCode ?? null,
      hours: d.hours ?? null,
      phone: d.phone ?? null,
      email: d.email ?? null,
      services: (d.services ?? "").split(/\n|,/).map((s) => s.trim()).filter(Boolean),
      evidenceUrl: d.evidenceUrl ?? null,
      verification: "NOT_VERIFIED" as const,
      published: false,
      verifiedById: null,
      verifiedAt: null,
    };
    const row = d.id ? await db.office.update({ where: { id: d.id }, data }) : await db.office.create({ data: { ...data, slug: slugify(d.name) } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: d.id ? "office.update" : "office.create", targetType: "office", targetId: row.id });
    refreshPublic(["/offices", "/job-mitra/locations"]);
  }, "Saved. The record must be verified before publication.");
}

export async function verifyOffice(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.locations.verify");
  return guarded(async () => {
    const { id, op } = z.object({ id: z.uuid(), op: z.enum(["publish", "suspend", "unpublish"]) }).parse(Object.fromEntries(fd));
    const o = await db.office.findUniqueOrThrow({ where: { id } });
    if (op === "publish" && !o.evidenceUrl) throw new z.ZodError([{ code: "custom", path: [], message: "Add an evidence link before verifying." }]);
    await db.office.update({
      where: { id },
      data: op === "publish" ? { verification: "VERIFIED", published: true, verifiedById: actor.id, verifiedAt: new Date() } : op === "suspend" ? { verification: "SUSPENDED", published: false } : { published: false },
    });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: `office.${op}`, targetType: "office", targetId: id });
    refreshPublic(["/offices", `/offices/${o.slug}`, "/job-mitra/locations", `/job-mitra/locations/${o.slug}`]);
  }, "Status updated.");
}

// ---- Contact directory -----------------------------------------------------

export async function saveContact(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.contacts.edit");
  return guarded(async () => {
    const d = z
      .object({
        id: opt(z.uuid()),
        label: z.string().trim().min(2).max(120),
        channel: z.enum(["PHONE", "EMAIL", "WHATSAPP", "CALLBACK"]),
        value: z.string().trim().min(3).max(200),
        departmentKey: opt(z.string().max(64)),
        verticalKey: opt(z.enum(VERTICAL_ORDER as [string, ...string[]])),
        hours: opt(z.string().max(200)),
        coverage: opt(z.string().max(200)),
      })
      .parse(Object.fromEntries(fd));
    if (d.channel === "EMAIL") z.email().parse(d.value);
    if (d.channel === "PHONE" || d.channel === "WHATSAPP") z.string().regex(/^\+?[\d\s()-]{8,20}$/, "Enter a phone number.").parse(d.value);
    const data = { ...d, id: undefined, departmentKey: d.departmentKey ?? null, verticalKey: d.verticalKey ?? null, hours: d.hours ?? null, coverage: d.coverage ?? null, verified: false, published: false, verifiedById: null, verifiedAt: null };
    const row = d.id ? await db.contactDirectoryEntry.update({ where: { id: d.id }, data }) : await db.contactDirectoryEntry.create({ data });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: d.id ? "contact.update" : "contact.create", targetType: "contact_directory", targetId: row.id });
    refreshPublic(["/contact"]);
  }, "Saved. Test the contact, then verify it to publish.");
}

export async function verifyContact(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.contacts.verify");
  return guarded(async () => {
    const { id, op } = z.object({ id: z.uuid(), op: z.enum(["publish", "unpublish", "delete"]) }).parse(Object.fromEntries(fd));
    if (op === "delete") await db.contactDirectoryEntry.delete({ where: { id } });
    else await db.contactDirectoryEntry.update({ where: { id }, data: op === "publish" ? { verified: true, published: true, verifiedById: actor.id, verifiedAt: new Date() } : { published: false } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: `contact.${op}`, targetType: "contact_directory", targetId: id });
    refreshPublic(["/contact"]);
  }, "Contact updated.");
}

// ---- Platforms ---------------------------------------------------------------

export async function savePlatform(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.platforms.edit");
  return guarded(async () => {
    const d = z
      .object({
        key: z.string().max(64),
        status: z.enum(["IN_DEVELOPMENT", "PLANNED", "PILOT", "LIVE", "SUSPENDED"]),
        verifiedUrl: opt(httpsUrl),
        releaseNote: opt(z.string().max(500)),
        urlVerified: z.enum(["on"]).optional(),
      })
      .parse(Object.fromEntries(fd));
    const canVerify = actor.permissions.has("registry.platforms.verify");
    if (d.status === "LIVE" && !canVerify) throw new z.ZodError([{ code: "custom", path: [], message: "Only a platform verifier can mark a platform Live." }]);
    const existing = await db.platformRegistry.findUniqueOrThrow({ where: { key: d.key } });
    const urlChanged = (d.verifiedUrl ?? null) !== existing.verifiedUrl;
    const urlVerified = canVerify ? d.urlVerified === "on" && Boolean(d.verifiedUrl) : urlChanged ? false : existing.urlVerified;
    await db.platformRegistry.update({
      where: { key: d.key },
      data: {
        status: d.status,
        verifiedUrl: d.verifiedUrl ?? null,
        releaseNote: d.releaseNote ?? null,
        urlVerified,
        urlVerifiedById: urlVerified ? actor.id : null,
        urlVerifiedAt: urlVerified ? new Date() : null,
        updatedById: actor.id,
      },
    });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "platform.update", targetType: "platform", targetId: d.key, metadata: { status: d.status, urlVerified } });
    refreshPublic(["/platforms", `/platforms/${d.key}`]);
  }, "Platform registry updated.");
}

// ---- Social ------------------------------------------------------------------

export async function saveSocial(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.social.edit");
  return guarded(async () => {
    const d = z
      .object({
        platform: z.enum(["LINKEDIN", "INSTAGRAM", "FACEBOOK", "YOUTUBE", "X", "OTHER"]),
        scope: z.enum(["corporate", ...VERTICAL_ORDER] as [string, ...string[]]),
        url: httpsUrl,
        label: z.string().trim().min(2).max(60),
        ownerRole: opt(z.string().max(80)),
      })
      .parse(Object.fromEntries(fd));
    const row = await db.socialAccount.create({ data: { ...d, ownerRole: d.ownerRole ?? null } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "social.create", targetType: "social", targetId: row.id });
  }, "Added. Confirm ownership, then verify it to publish.");
}

export async function verifySocial(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("registry.social.verify");
  return guarded(async () => {
    const { id, op } = z.object({ id: z.uuid(), op: z.enum(["publish", "unpublish", "delete"]) }).parse(Object.fromEntries(fd));
    if (op === "delete") await db.socialAccount.delete({ where: { id } });
    else await db.socialAccount.update({ where: { id }, data: op === "publish" ? { verified: true, published: true, verifiedById: actor.id, verifiedAt: new Date() } : { published: false } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: `social.${op}`, targetType: "social", targetId: id });
    refreshPublic(["/"]);
  }, "Social account updated.");
}
