import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { getAuth } from "@/lib/auth/auth";
import { hashPassword } from "@/lib/auth/password";
import type { Actor } from "@/lib/auth/session";
import type { RequestContext } from "@/lib/security/request";
import { isRoleKey, type RoleKey } from "@/config/permissions";
import { siteUrl } from "@/lib/site";

export class UserAdminError extends Error {}

function canGrant(actor: Actor, roles: RoleKey[]): boolean {
  if (!actor.permissions.has("roles.assign")) return false;
  return !roles.includes("SUPER_ADMIN") || actor.permissions.has("roles.assign.super");
}

async function assertCanManage(actor: Actor, targetId: string) {
  if (targetId === actor.id) throw new UserAdminError("You cannot change your own access. Ask another administrator.");
  const target = await db.user.findUnique({ where: { id: targetId }, select: { roles: { select: { roleKey: true } } } });
  if (!target) throw new UserAdminError("User not found.");
  if (target.roles.some((r) => r.roleKey === "SUPER_ADMIN") && !actor.permissions.has("roles.assign.super")) {
    throw new UserAdminError("Only a Super Admin can change a Super Admin account.");
  }
}

/** Revoking sessions forces re-authentication, so privilege changes apply immediately. */
async function revokeSessions(userId: string) {
  await db.session.deleteMany({ where: { userId } });
}

/**
 * Creates a staff account with an unusable random password and emails a single-use
 * set-password link (which also verifies the address). No public sign-up exists.
 */
export async function createUser(actor: Actor, ctx: RequestContext, input: { name: string; email: string; roles: string[] }) {
  const roles = input.roles.filter(isRoleKey);
  if (!roles.length) throw new UserAdminError("Choose at least one role.");
  if (!canGrant(actor, roles)) throw new UserAdminError("You cannot grant one of the selected roles.");
  const email = input.email.toLowerCase();
  if (await db.user.findUnique({ where: { email } })) throw new UserAdminError("An account with that email already exists.");
  const id = randomBytes(16).toString("hex");
  await db.$transaction(async (tx) => {
    await tx.user.create({ data: { id, name: input.name, email, emailVerified: false } });
    await tx.account.create({
      data: { id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", userId: id, password: await hashPassword(randomBytes(32).toString("base64url")) },
    });
    await tx.userRole.createMany({ data: roles.map((roleKey) => ({ userId: id, roleKey, grantedById: actor.id })) });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "user.create", targetType: "user", targetId: id, metadata: { roles } }, tx);
  });
  await getAuth().api.requestPasswordReset({ body: { email, redirectTo: `${siteUrl()}/admin/reset-password` } });
  return id;
}

export async function setRoles(actor: Actor, ctx: RequestContext, userId: string, rolesIn: string[]) {
  await assertCanManage(actor, userId);
  const roles = rolesIn.filter(isRoleKey);
  if (!canGrant(actor, roles)) throw new UserAdminError("You cannot grant one of the selected roles.");
  await db.$transaction(async (tx) => {
    await tx.userRole.deleteMany({ where: { userId } });
    if (roles.length) await tx.userRole.createMany({ data: roles.map((roleKey) => ({ userId, roleKey, grantedById: actor.id })) });
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "user.roles", targetType: "user", targetId: userId, metadata: { roles } }, tx);
  });
  await revokeSessions(userId);
}

export async function setActive(actor: Actor, ctx: RequestContext, userId: string, active: boolean) {
  await assertCanManage(actor, userId);
  await db.user.update({ where: { id: userId }, data: { isActive: active } });
  if (!active) await revokeSessions(userId);
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: active ? "user.enable" : "user.disable", targetType: "user", targetId: userId });
}

export async function resetMfa(actor: Actor, ctx: RequestContext, userId: string) {
  await assertCanManage(actor, userId);
  await db.$transaction([db.twoFactor.deleteMany({ where: { userId } }), db.user.update({ where: { id: userId }, data: { twoFactorEnabled: false } })]);
  await revokeSessions(userId);
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "user.mfa_reset", targetType: "user", targetId: userId });
}

export async function sendSetPasswordLink(actor: Actor, ctx: RequestContext, userId: string) {
  await assertCanManage(actor, userId);
  const u = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!u) throw new UserAdminError("User not found.");
  await getAuth().api.requestPasswordReset({ body: { email: u.email, redirectTo: `${siteUrl()}/admin/reset-password` } });
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "user.reset_link", targetType: "user", targetId: userId });
}
