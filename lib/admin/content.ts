"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { Prisma } from "@/lib/generated/prisma/client";
import { recordAudit } from "@/lib/audit";
import { routeForPath } from "@/config/routes";
import { isSensitiveContentPath } from "@/config/permissions";
import { slugify } from "@/lib/validation/common";
import { logger } from "@/lib/logging/logger";

/**
 * CMS workflow: edit → submit for review → publish by a DIFFERENT person (four-eyes).
 * Legal and corporate-fact pages additionally require `content.publish.sensitive`.
 * Content is stored and rendered as plain text — never as HTML.
 */

class ContentError extends Error {}

async function guarded(fn: () => Promise<void>, ok: string): Promise<ActionResult> {
  try {
    await fn();
    return { ok: true, message: ok };
  } catch (err) {
    if (err instanceof ContentError) return { ok: false, message: err.message };
    if (err instanceof z.ZodError) return { ok: false, message: err.issues[0]?.message ?? "Invalid values." };
    logger.error("admin.content_failed", { err });
    return { ok: false, message: "The change could not be saved." };
  }
}

const editablePath = z.string().refine((p) => {
  const r = routeForPath(p);
  return Boolean(r && !r.template);
}, "Not an editable route.");

const overrideSchema = z.object({
  title: z.string().trim().max(160).optional(),
  lead: z.string().trim().max(600).optional(),
  metaTitle: z.string().trim().max(70).optional(),
  metaDescription: z.string().trim().max(170).optional(),
});

function clean(o: z.infer<typeof overrideSchema>) {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v)) as Prisma.InputJsonObject;
}

export async function savePageDraft(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.edit");
  return guarded(async () => {
    const path = editablePath.parse(fd.get("path"));
    const draft = clean(overrideSchema.parse(Object.fromEntries(fd)));
    const page = await db.contentPage.upsert({
      where: { path },
      create: { path, draft, draftStatus: "DRAFT", draftUpdatedById: actor.id },
      update: { draft, draftStatus: "DRAFT", draftUpdatedById: actor.id, submittedById: null },
    });
    await db.contentRevision.create({ data: { contentPageId: page.id, version: page.publishedVersion, snapshot: draft, action: "draft_saved", actorId: actor.id } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "content.draft", targetType: "page", targetId: path });
    revalidatePath("/admin/content");
  }, "Draft saved. Submit it for review when ready.");
}

export async function submitPage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.submit");
  return guarded(async () => {
    const path = editablePath.parse(fd.get("path"));
    const page = await db.contentPage.findUnique({ where: { path } });
    if (!page?.draft) throw new ContentError("Save a draft first.");
    await db.contentPage.update({ where: { path }, data: { draftStatus: "IN_REVIEW", submittedById: actor.id } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "content.submit", targetType: "page", targetId: path });
    revalidatePath("/admin/content");
  }, "Submitted for review.");
}

export async function publishPage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.publish");
  return guarded(async () => {
    const path = editablePath.parse(fd.get("path"));
    if (isSensitiveContentPath(path) && !actor.permissions.has("content.publish.sensitive")) {
      throw new ContentError("Legal and corporate-information pages need a sensitive-content approver.");
    }
    const page = await db.contentPage.findUnique({ where: { path } });
    if (!page?.draft || page.draftStatus !== "IN_REVIEW") throw new ContentError("Only drafts submitted for review can be published.");
    if (page.submittedById === actor.id || page.draftUpdatedById === actor.id) throw new ContentError("A different person must approve and publish this change.");
    const version = page.publishedVersion + 1;
    await db.$transaction([
      db.contentPage.update({ where: { path }, data: { published: page.draft as Prisma.InputJsonValue, publishedVersion: version, publishedAt: new Date(), publishedById: actor.id, draftStatus: "PUBLISHED" } }),
      db.contentRevision.create({ data: { contentPageId: page.id, version, snapshot: page.draft as Prisma.InputJsonValue, action: "published", actorId: actor.id } }),
    ]);
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "content.publish", targetType: "page", targetId: path, metadata: { version } });
    revalidatePath(path);
    revalidatePath("/admin/content");
  }, "Published.");
}

export async function unpublishPage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.publish");
  return guarded(async () => {
    const path = editablePath.parse(fd.get("path"));
    if (isSensitiveContentPath(path) && !actor.permissions.has("content.publish.sensitive")) throw new ContentError("Sensitive page.");
    await db.contentPage.update({ where: { path }, data: { published: Prisma.DbNull, publishedById: actor.id } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "content.unpublish", targetType: "page", targetId: path });
    revalidatePath(path);
    revalidatePath("/admin/content");
  }, "Override removed; the approved default content is shown.");
}

export async function restoreRevision(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.edit");
  return guarded(async () => {
    const id = z.uuid().parse(fd.get("revisionId"));
    const rev = await db.contentRevision.findUniqueOrThrow({ where: { id }, include: { contentPage: true } });
    await db.contentPage.update({ where: { id: rev.contentPageId }, data: { draft: rev.snapshot as Prisma.InputJsonValue, draftStatus: "DRAFT", draftUpdatedById: actor.id, submittedById: null } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "content.restore", targetType: "page", targetId: rev.contentPage.path, metadata: { revision: id } });
    revalidatePath("/admin/content");
  }, "Revision restored as a new draft.");
}

// ---- FAQs ----------------------------------------------------------------------

const faqScope = z.string().regex(/^(general|[a-z-]+|partner:[a-z-]+|platform:[a-z-]+)$/).max(60);

export async function saveFaq(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.edit");
  return guarded(async () => {
    const d = z
      .object({ id: z.preprocess((v) => v || undefined, z.uuid().optional()), scope: faqScope, question: z.string().trim().min(5).max(300), answer: z.string().trim().min(5).max(3000), sortOrder: z.coerce.number().int().min(0).max(999) })
      .parse(Object.fromEntries(fd));
    const data = { scope: d.scope, question: d.question, answer: d.answer, sortOrder: d.sortOrder, status: "DRAFT" as const, createdById: actor.id, submittedById: null, approvedById: null };
    const row = d.id ? await db.faq.update({ where: { id: d.id }, data }) : await db.faq.create({ data });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "faq.save", targetType: "faq", targetId: row.id });
    revalidatePath("/admin/content/faqs");
  }, "FAQ saved as a draft (it is hidden until published).");
}

export async function moveFaq(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.edit");
  return guarded(async () => {
    const { id, op } = z.object({ id: z.uuid(), op: z.enum(["submit", "publish", "archive"]) }).parse(Object.fromEntries(fd));
    const faq = await db.faq.findUniqueOrThrow({ where: { id } });
    if (op === "submit") {
      if (!actor.permissions.has("content.submit")) throw new ContentError("You cannot submit content.");
      await db.faq.update({ where: { id }, data: { status: "IN_REVIEW", submittedById: actor.id } });
    } else if (op === "publish") {
      if (!actor.permissions.has("content.publish")) throw new ContentError("You cannot publish content.");
      if (faq.status !== "IN_REVIEW") throw new ContentError("Submit the FAQ for review first.");
      if (faq.submittedById === actor.id || faq.createdById === actor.id) throw new ContentError("A different person must approve and publish this FAQ.");
      await db.faq.update({ where: { id }, data: { status: "PUBLISHED", approvedById: actor.id, publishedAt: new Date() } });
    } else {
      await db.faq.update({ where: { id }, data: { status: "ARCHIVED" } });
    }
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: `faq.${op}`, targetType: "faq", targetId: id });
    revalidatePath("/admin/content/faqs");
    revalidatePath("/", "layout");
  }, "FAQ updated.");
}

// ---- Insights -------------------------------------------------------------------

export async function savePost(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.edit");
  return guarded(async () => {
    const d = z
      .object({
        id: z.preprocess((v) => v || undefined, z.uuid().optional()),
        title: z.string().trim().min(5).max(160),
        excerpt: z.string().trim().min(10).max(300),
        body: z.string().trim().min(50).max(40_000),
        authorName: z.string().trim().min(2).max(120),
        sources: z.string().max(4000),
      })
      .parse(Object.fromEntries(fd));
    const sources = d.sources
      .split("\n")
      .map((l) => l.split("|").map((s) => s.trim()))
      .filter(([label, url]) => label && url)
      .map(([label, url]) => ({ label: label!, url: z.url({ protocol: /^https$/ }).parse(url) }));
    const data = { title: d.title, excerpt: d.excerpt, body: d.body, authorName: d.authorName, sources, status: "DRAFT" as const, createdById: actor.id, submittedById: null, approvedById: null };
    const row = d.id ? await db.blogPost.update({ where: { id: d.id }, data }) : await db.blogPost.create({ data: { ...data, slug: slugify(d.title) } });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "post.save", targetType: "post", targetId: row.id });
    revalidatePath("/admin/content/insights");
  }, "Article saved as a draft.");
}

export async function movePost(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { actor, ctx } = await requireAdmin("content.edit");
  return guarded(async () => {
    const { id, op } = z.object({ id: z.uuid(), op: z.enum(["submit", "publish", "archive"]) }).parse(Object.fromEntries(fd));
    const post = await db.blogPost.findUniqueOrThrow({ where: { id } });
    if (op === "submit") {
      if (!actor.permissions.has("content.submit")) throw new ContentError("You cannot submit content.");
      await db.blogPost.update({ where: { id }, data: { status: "IN_REVIEW", submittedById: actor.id } });
    } else if (op === "publish") {
      if (!actor.permissions.has("content.publish")) throw new ContentError("You cannot publish content.");
      if (post.status !== "IN_REVIEW") throw new ContentError("Submit the article for editorial review first.");
      if (post.submittedById === actor.id || post.createdById === actor.id) throw new ContentError("A different editor must approve and publish this article.");
      await db.blogPost.update({ where: { id }, data: { status: "PUBLISHED", approvedById: actor.id, publishedAt: new Date() } });
    } else {
      await db.blogPost.update({ where: { id }, data: { status: "ARCHIVED" } });
    }
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: `post.${op}`, targetType: "post", targetId: id });
    revalidatePath("/insights");
    revalidatePath(`/insights/${post.slug}`);
    revalidatePath("/");
    revalidatePath("/admin/content/insights");
  }, "Article updated.");
}
