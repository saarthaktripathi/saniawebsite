import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { createUser, resetMfa, sendSetPasswordLink, setActive, setRoles, UserAdminError } from "@/lib/admin/users";
import { AdminPage, Field, Panel, fmtDate, inputCls } from "@/components/admin/ui";
import { ActionForm, type ActionResult } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";
import { ROLES, type RoleKey } from "@/config/permissions";
import { logger } from "@/lib/logging/logger";

export const metadata = { title: "Users and roles" };

async function wrap(fn: () => Promise<unknown>, ok: string): Promise<ActionResult> {
  try {
    await fn();
    revalidatePath("/admin/users");
    return { ok: true, message: ok };
  } catch (err) {
    if (err instanceof UserAdminError) return { ok: false, message: err.message };
    logger.error("admin.user_action_failed", { err });
    return { ok: false, message: "The change could not be saved." };
  }
}

async function createAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("users.manage");
  const p = z.object({ name: z.string().trim().min(2).max(120), email: z.email().max(254), roles: z.array(z.string()).min(1) }).safeParse({ name: fd.get("name"), email: fd.get("email"), roles: fd.getAll("roles") });
  if (!p.success) return { ok: false, message: "Enter a name, a valid email and at least one role." };
  return wrap(() => createUser(actor, ctx, p.data), "Account created. A single-use set-password link has been queued for the user.");
}

async function rolesAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("users.manage");
  const p = z.object({ userId: z.string().min(8).max(64), roles: z.array(z.string()) }).safeParse({ userId: fd.get("userId"), roles: fd.getAll("roles") });
  if (!p.success) return { ok: false, message: "Invalid request." };
  return wrap(() => setRoles(actor, ctx, p.data.userId, p.data.roles), "Roles updated. The user's sessions were signed out.");
}

async function stateAction(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("users.manage");
  const p = z.object({ userId: z.string().min(8).max(64), op: z.enum(["disable", "enable", "mfa", "link"]) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, message: "Invalid request." };
  const { userId, op } = p.data;
  if (op === "mfa") return wrap(() => resetMfa(actor, ctx, userId), "MFA reset. The user must enrol again at next sign-in.");
  if (op === "link") return wrap(() => sendSetPasswordLink(actor, ctx, userId), "Set-password link queued.");
  return wrap(() => setActive(actor, ctx, userId, op === "enable"), op === "enable" ? "Account enabled." : "Account disabled and signed out.");
}

export default async function UsersPage() {
  const { actor } = await requireAdmin("users.manage");
  const users = await db.user.findMany({ orderBy: { name: "asc" }, include: { roles: true } });
  const grantable = (Object.keys(ROLES) as RoleKey[]).filter((r) => r !== "SUPER_ADMIN" || actor.permissions.has("roles.assign.super"));
  return (
    <AdminPage title="Users and roles" description="Staff accounts only. There is no public sign-up. Role changes sign the user out so new permissions apply immediately.">
      <Panel title="Create a staff account" className="mb-8">
        <ActionForm action={createAction} submitLabel="Create account">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Full name">
              <input name="name" required className={inputCls} />
            </Field>
            <Field label="Work email">
              <input name="email" type="email" required className={inputCls} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1 text-caption font-bold">Roles</legend>
            <div className="grid gap-1 text-small sm:grid-cols-3">
              {grantable.map((r) => (
                <label key={r} className="flex items-center gap-2">
                  <input type="checkbox" name="roles" value={r} className="size-4 accent-royal" /> {ROLES[r].name}
                </label>
              ))}
            </div>
          </fieldset>
        </ActionForm>
      </Panel>
      <div className="space-y-4">
        {users.map((u) => {
          const roles = u.roles.map((r) => r.roleKey);
          const self = u.id === actor.id;
          return (
            <Panel key={u.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">
                    {u.name} {self && <span className="text-caption text-ink-600">(you)</span>}
                  </p>
                  <p className="text-small text-ink-600">{u.email}</p>
                  <p className="text-caption text-ink-600">Last sign-in: {fmtDate(u.lastLoginAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!u.isActive && <Badge tone="danger">Disabled</Badge>}
                  {!u.emailVerified && <Badge tone="warning">Not activated</Badge>}
                  <Badge tone={u.twoFactorEnabled ? "success" : "warning"}>{u.twoFactorEnabled ? "MFA on" : "MFA not enrolled"}</Badge>
                </div>
              </div>
              {!self && (
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <ActionForm action={rolesAction} submitLabel="Save roles" variant="secondary">
                    <input type="hidden" name="userId" value={u.id} />
                    <div className="grid gap-1 text-small sm:grid-cols-2">
                      {grantable.map((r) => (
                        <label key={r} className="flex items-center gap-2">
                          <input type="checkbox" name="roles" value={r} defaultChecked={roles.includes(r)} className="size-4 accent-royal" /> {ROLES[r].name}
                        </label>
                      ))}
                    </div>
                  </ActionForm>
                  <div className="flex flex-wrap content-start gap-2">
                    <ActionForm action={stateAction} submitLabel={u.isActive ? "Disable" : "Enable"} variant="secondary" inline confirmText={u.isActive ? "Disable this account and sign it out?" : undefined}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="op" value={u.isActive ? "disable" : "enable"} />
                    </ActionForm>
                    <ActionForm action={stateAction} submitLabel="Reset MFA" variant="secondary" inline confirmText="Reset this user's MFA?">
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="op" value="mfa" />
                    </ActionForm>
                    <ActionForm action={stateAction} submitLabel="Send set-password link" variant="secondary" inline>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="op" value="link" />
                    </ActionForm>
                  </div>
                </div>
              )}
            </Panel>
          );
        })}
      </div>
    </AdminPage>
  );
}
