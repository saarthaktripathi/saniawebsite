import "server-only";
import { FALLBACK_DEPARTMENT } from "@/config/departments";
import type { Prisma } from "@/lib/generated/prisma/client";

export interface RoutingDecision {
  departmentKey: string;
  routingState: "ROUTED" | "FALLBACK";
  restricted: boolean;
  slaHours: number | null;
  /** Active owner user ids to alert (primary first). */
  ownerIds: string[];
  reason: "owned" | "no_active_owner" | "department_inactive" | "department_missing";
}

/**
 * Resolves the queue for a category. An enquiry is ROUTED only when its department is active
 * and has at least one active owner; otherwise it stays in its own queue (so restricted data
 * does not move to a broader queue) but is flagged FALLBACK and surfaced in the monitored
 * fallback view with an alert (V3-065, QA-017).
 */
export async function resolveRouting(tx: Prisma.TransactionClient, departmentKey: string): Promise<RoutingDecision> {
  const dept = await tx.department.findUnique({
    where: { key: departmentKey },
    include: {
      primaryOwner: { select: { id: true, isActive: true } },
      backupOwner: { select: { id: true, isActive: true } },
    },
  });
  if (!dept) {
    return { departmentKey: FALLBACK_DEPARTMENT, routingState: "FALLBACK", restricted: false, slaHours: null, ownerIds: [], reason: "department_missing" };
  }
  const ownerIds = [dept.primaryOwner, dept.backupOwner].filter((u) => u?.isActive).map((u) => u!.id);
  if (!dept.active) {
    return { departmentKey: dept.key, routingState: "FALLBACK", restricted: dept.restricted, slaHours: dept.slaHours, ownerIds: [], reason: "department_inactive" };
  }
  return {
    departmentKey: dept.key,
    routingState: ownerIds.length ? "ROUTED" : "FALLBACK",
    restricted: dept.restricted,
    slaHours: dept.slaHours,
    ownerIds,
    reason: ownerIds.length ? "owned" : "no_active_owner",
  };
}
