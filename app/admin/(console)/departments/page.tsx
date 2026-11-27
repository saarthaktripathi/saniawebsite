import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { AdminPage, Field, Panel, inputCls } from "@/components/admin/ui";
import { ActionForm, type ActionResult } from "@/components/admin/action-form";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Departments" };

async function saveDepartment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  "use server";
  const { actor, ctx } = await requireAdmin("departments.manage");
  const p = z
    .object({
      key: z.string().min(2).max(64),
      primaryOwnerId: z.string().max(64),
      backupOwnerId: z.string().max(64),
      slaHours: z.union([z.literal(""), z.coerce.number().int().min(1).max(240)]),
      active: z.enum(["on"]).optional(),
      members: z.array(z.string().max(64)).max(100),
    })
    .safeParse({ ...Object.fromEntries(fd), members: fd.getAll("members") });
  if (!p.success) return { ok: false, message: "Invalid values." };
  const d = p.data;
  const ids = [d.primaryOwnerId, d.backupOwnerId, ...d.members].filter(Boolean);
  const valid = await db.user.count({ where: { id: { in: ids }, isActive: true } });
  if (valid !== new Set(ids).size) return { ok: false, message: "Owners and members must be active users." };
  if (d.primaryOwnerId && d.primaryOwnerId === d.backupOwnerId) return { ok: false, message: "Primary and backup owners must differ." };
  const members = Array.from(new Set([...d.members, d.primaryOwnerId, d.backupOwnerId].filter(Boolean)));
  await db.$transaction(async (tx) => {
    await tx.department.update({
      where: { key: d.key },
      data: { primaryOwnerId: d.primaryOwnerId || null, backupOwnerId: d.backupOwnerId || null, slaHours: d.slaHours === "" ? null : d.slaHours, active: d.active === "on" },
    });
    await tx.departmentMember.deleteMany({ where: { departmentKey: d.key, userId: { notIn: members } } });
    for (const userId of members) await tx.departmentMember.upsert({ where: { departmentKey_userId: { departmentKey: d.key, userId } }, create: { departmentKey: d.key, userId }, update: {} });
    // Fallback-queue enquiries become routed once the queue has an owner.
    if (d.active === "on" && (d.primaryOwnerId || d.backupOwnerId)) {
      await tx.enquiry.updateMany({ where: { departmentKey: d.key, routingState: "FALLBACK" }, data: { routingState: "ROUTED" } });
    }
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "department.update", targetType: "department", targetId: d.key, metadata: { members: members.length } }, tx);
  });
  revalidatePath("/admin/departments");
  return { ok: true, message: "Department saved." };
}

export default async function DepartmentsPage() {
  await requireAdmin("departments.manage");
  const [departments, users] = await Promise.all([
    db.department.findMany({ orderBy: { name: "asc" }, include: { members: { select: { userId: true } }, _count: { select: { enquiries: { where: { routingState: "FALLBACK" } } } } } }),
    db.user.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, email: true } }),
  ]);
  return (
    <AdminPage title="Departments and queues" description="Assign a primary and backup owner to every queue (workbook DEV-046). Queues without an active owner send enquiries to the monitored fallback queue.">
      <div className="grid gap-6 xl:grid-cols-2">
        {departments.map((d) => (
          <Panel key={d.key} title={d.name}>
            <div className="mb-3 flex flex-wrap gap-2">
              {d.restricted && <Badge tone="warning">Restricted</Badge>}
              {!d.primaryOwnerId && !d.backupOwnerId && <Badge tone="danger">No owner</Badge>}
              {d._count.enquiries > 0 && <Badge tone="danger">{d._count.enquiries} in fallback</Badge>}
            </div>
            <ActionForm action={saveDepartment} submitLabel="Save department">
              <input type="hidden" name="key" value={d.key} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Primary owner">
                  <select name="primaryOwnerId" defaultValue={d.primaryOwnerId ?? ""} className={inputCls}>
                    <option value="">None</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Backup owner">
                  <select name="backupOwnerId" defaultValue={d.backupOwnerId ?? ""} className={inputCls}>
                    <option value="">None</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="First-response SLA (business hours)">
                  <input name="slaHours" type="number" min={1} max={240} defaultValue={d.slaHours ?? ""} className={inputCls} />
                </Field>
                <label className="flex items-center gap-2 pt-5 text-small font-bold">
                  <input type="checkbox" name="active" defaultChecked={d.active} className="size-4 accent-royal" /> Active
                </label>
              </div>
              <fieldset>
                <legend className="mb-1 text-caption font-bold">Queue members</legend>
                <div className="grid max-h-40 gap-1 overflow-y-auto rounded-control border border-ink-100 p-2 text-small sm:grid-cols-2">
                  {users.map((u) => (
                    <label key={u.id} className="flex items-center gap-2">
                      <input type="checkbox" name="members" value={u.id} defaultChecked={d.members.some((m) => m.userId === u.id)} className="size-4 accent-royal" />
                      {u.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            </ActionForm>
          </Panel>
        ))}
      </div>
    </AdminPage>
  );
}
