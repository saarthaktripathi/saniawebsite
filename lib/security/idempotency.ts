import "server-only";
import { db } from "@/lib/database/client";
import { Prisma } from "@/lib/generated/prisma/client";
import { sha256Hex } from "./crypto";

const TTL_HOURS = 24;

export const IDEMPOTENCY_KEY_PATTERN = /^[A-Za-z0-9_-]{16,128}$/;

export type IdempotencyLookup =
  | { state: "new" }
  | { state: "replay"; code: number; body: unknown }
  | { state: "conflict" };

/** Hash of the request body used to detect key reuse with different content. */
export function requestHash(body: unknown): string {
  return sha256Hex(JSON.stringify(body));
}

export async function lookupIdempotency(scope: string, key: string, hash: string): Promise<IdempotencyLookup> {
  const rec = await db.idempotencyRecord.findUnique({ where: { key: `${scope}:${key}` } });
  if (!rec || rec.expiresAt < new Date()) return { state: "new" };
  if (rec.requestHash !== hash) return { state: "conflict" };
  return { state: "replay", code: rec.responseCode, body: rec.responseBody };
}

/**
 * Stores the outcome. Uses the unique primary key so two concurrent requests with the same key
 * cannot both be recorded; the loser receives `false` and should replay the winner's result.
 */
export async function storeIdempotency(
  tx: Prisma.TransactionClient,
  scope: string,
  key: string,
  hash: string,
  code: number,
  body: Prisma.InputJsonValue,
): Promise<void> {
  await tx.idempotencyRecord.create({
    data: {
      key: `${scope}:${key}`,
      scope,
      requestHash: hash,
      responseCode: code,
      responseBody: body,
      expiresAt: new Date(Date.now() + TTL_HOURS * 3600_000),
    },
  });
}

export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}
