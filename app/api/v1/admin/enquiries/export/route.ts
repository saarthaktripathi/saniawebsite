import { getActorFromHeaders } from "@/lib/auth/session";
import { scopedEnquiryWhere } from "@/lib/auth/authorize";
import { db } from "@/lib/database/client";
import { recordAudit } from "@/lib/audit";
import { requestContext } from "@/lib/security/request";
import { apiError } from "@/lib/api/http";
import { categoryLabel } from "@/lib/crm/admin-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Neutralises spreadsheet formula injection and quotes CSV cells. */
export function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** GET /api/v1/admin/enquiries/export — permission `enquiry.export`, scoped to the actor, audited. */
export async function GET(req: Request) {
  const ctx = requestContext(req.headers);
  const actor = await getActorFromHeaders(req.headers);
  if (!actor) return apiError(401, "unauthorized", "Sign in required.");
  if (!actor.permissions.has("enquiry.export")) {
    await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.export", outcome: "DENIED" });
    return apiError(403, "forbidden", "Export is not permitted for your role.");
  }
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const category = url.searchParams.get("category");
  const where = scopedEnquiryWhere(actor, {
    ...(status ? { status: status as never } : {}),
    ...(category ? { categoryKey: category } : {}),
  });
  if (!where) return apiError(403, "forbidden", "No enquiry access.");
  const rows = await db.enquiry.findMany({
    where,
    orderBy: { submittedAt: "desc" },
    take: 5000,
    select: {
      reference: true,
      categoryKey: true,
      status: true,
      priority: true,
      departmentKey: true,
      city: true,
      submittedAt: true,
      contact: { select: { fullName: true, email: true, phone: true, erasedAt: true } },
      organization: { select: { name: true } },
    },
  });
  const header = ["reference", "form", "status", "priority", "department", "city", "submitted_at", "name", "email", "phone", "organization"];
  const lines = [header.join(",")].concat(
    rows.map((r) =>
      [
        r.reference,
        categoryLabel(r.categoryKey),
        r.status,
        r.priority,
        r.departmentKey,
        r.city,
        r.submittedAt.toISOString(),
        r.contact.erasedAt ? "[erased]" : r.contact.fullName,
        r.contact.erasedAt ? "" : r.contact.email,
        r.contact.erasedAt ? "" : r.contact.phone,
        r.organization?.name,
      ]
        .map(csvCell)
        .join(","),
    ),
  );
  await recordAudit({ id: actor.id, roles: actor.roles }, ctx, { action: "enquiry.export", metadata: { rows: rows.length } });
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sania-enquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
