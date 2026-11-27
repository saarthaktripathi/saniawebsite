import "server-only";
import { hash, verify } from "@node-rs/argon2";

// OWASP-recommended Argon2id parameters (m=19 MiB, t=2, p=1).
const OPTIONS = { algorithm: 2 /* Argon2id */, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

export async function verifyPassword({ hash: digest, password }: { hash: string; password: string }): Promise<boolean> {
  try {
    return await verify(digest, password);
  } catch {
    return false;
  }
}

/** Minimum policy for admin accounts (length over composition, per NIST SP 800-63B). */
export function passwordProblems(pw: string, email?: string): string[] {
  const out: string[] = [];
  if (pw.length < 12) out.push("Use at least 12 characters.");
  if (pw.length > 128) out.push("Use at most 128 characters.");
  if (email && pw.toLowerCase().includes(email.split("@")[0]!.toLowerCase())) out.push("Do not include your email name.");
  if (/^(.)\1+$/.test(pw)) out.push("Do not repeat a single character.");
  return out;
}
