import "server-only";
import { db } from "@/lib/database/client";
import type { Prisma } from "@/lib/generated/prisma/client";
import { logger } from "@/lib/logging/logger";
import type { RequestContext } from "@/lib/security/request";

export interface AuditActor {
  id: string;
  roles: string[];
}

export interface AuditEvent {
  action: string;
  targetType?: string;
  targetId?: string;
  outcome?: "SUCCESS" | "FAILURE" | "DENIED";
  /** Identifiers and changed field NAMES only — never form contents, passwords or tokens. */
  metadata?: Prisma.InputJsonValue;
}

type Writer = Pick<Prisma.TransactionClient, "auditLog">;

export async function recordAudit(actor: AuditActor | null, ctx: RequestContext | null, e: AuditEvent, client: Writer = db): Promise<void> {
  try {
    await client.auditLog.create({
      data: {
        actorId: actor?.id ?? null,
        actorRoles: actor?.roles ?? [],
        action: e.action,
        targetType: e.targetType,
        targetId: e.targetId,
        outcome: e.outcome ?? "SUCCESS",
        requestId: ctx?.requestId,
        ipHash: ctx?.ipHash,
        metadata: e.metadata,
      },
    });
  } catch (err) {
    // Audit failure must be visible but must not leak the event contents.
    logger.error("audit.write_failed", { action: e.action, err });
    if (client !== db) throw err; // inside a transaction: fail the whole change
  }
}
