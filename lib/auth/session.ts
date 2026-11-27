import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/database/client";
import { env } from "@/lib/env";
import { hasPermission, permissionsFor, type Permission } from "@/config/permissions";
import { recordAudit } from "@/lib/audit";
import { requestContext, type RequestContext } from "@/lib/security/request";
import { getAuth } from "./auth";

export interface Actor {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: Set<Permission>;
  departments: string[];
  twoFactorEnabled: boolean;
}

/**
 * Resolves the signed-in staff member. Roles, active status and department memberships are
 * re-read from the database on every request, so revocations take effect immediately.
 */
export async function getActorFromHeaders(h: Headers): Promise<Actor | null> {
  const session = await getAuth().api.getSession({ headers: h });
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      isActive: true,
      twoFactorEnabled: true,
      roles: { select: { roleKey: true } },
      departmentMemberships: { select: { departmentKey: true } },
    },
  });
  if (!user?.isActive) return null;
  const roles = user.roles.map((r) => r.roleKey);
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    roles,
    permissions: permissionsFor(roles),
    departments: user.departmentMemberships.map((d) => d.departmentKey),
    twoFactorEnabled: Boolean(user.twoFactorEnabled),
  };
}

export function mfaSetupRequired(actor: Actor): boolean {
  return env().MFA_REQUIRED && !actor.twoFactorEnabled;
}

export interface AdminAuth {
  actor: Actor;
  ctx: RequestContext;
}

/**
 * For admin pages and server actions. Deny by default: no session → login; MFA required but not
 * enrolled → security page; missing permission → audited denial and forbidden page.
 */
export async function requireAdmin(permission?: Permission, opts: { allowWithoutMfa?: boolean } = {}): Promise<AdminAuth> {
  const h = await headers();
  const ctx = requestContext(h);
  const actor = await getActorFromHeaders(h);
  if (!actor) redirect("/admin/login");
  if (!opts.allowWithoutMfa && mfaSetupRequired(actor)) redirect("/admin/security?mfa=required");
  if (actor.roles.length === 0) redirect("/admin/forbidden");
  if (permission && !hasPermission(actor.roles, permission)) {
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "authz.denied", outcome: "DENIED", metadata: { permission } });
    redirect("/admin/forbidden");
  }
  return { actor, ctx };
}

export function can(actor: Actor, permission: Permission): boolean {
  return actor.permissions.has(permission);
}

/** Like requireAdmin, but passes when the actor holds ANY of the listed permissions. */
export async function requireAnyPermission(permissions: Permission[]): Promise<AdminAuth> {
  const auth = await requireAdmin();
  if (!permissions.some((p) => auth.actor.permissions.has(p))) {
    await recordAudit({ id: auth.actor.id, roles: auth.actor.roles }, auth.ctx, { action: "authz.denied", outcome: "DENIED", metadata: { anyOf: permissions } });
    redirect("/admin/forbidden");
  }
  return auth;
}

export const ENQUIRY_READ_PERMISSIONS: Permission[] = ["enquiry.read", "enquiry.read.all", "enquiry.read.restricted"];
