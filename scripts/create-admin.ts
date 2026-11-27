/**
 * Creates (or promotes) the first Super Admin. Run once per environment, from a trusted shell:
 *
 *   ADMIN_EMAIL=you@company ADMIN_NAME="Your Name" ADMIN_PASSWORD='long passphrase' npm run admin:create
 *
 * The password must be 12+ characters. MFA enrolment is enforced at first sign-in when
 * MFA_REQUIRED=true. Never commit or share these values.
 *
 * `--if-missing` (used on hosted start-up) does nothing when ADMIN_* is unset or a Super Admin
 * already exists, so restarts never reset an existing password.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/database/client";
import { hashPassword, passwordProblems } from "@/lib/auth/password";

const ifMissing = process.argv.includes("--if-missing");

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "").toLowerCase().trim();
  const name = (process.env.ADMIN_NAME ?? "").trim();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (ifMissing) {
    if (!email || !name || !password) return console.log("admin bootstrap skipped (ADMIN_* not set)");
    if (await db.userRole.count({ where: { roleKey: "SUPER_ADMIN" } })) return console.log("admin bootstrap skipped (a Super Admin exists)");
  }
  if (!email || !name || !password) throw new Error("Set ADMIN_EMAIL, ADMIN_NAME and ADMIN_PASSWORD.");
  const problems = passwordProblems(password, email);
  if (problems.length) throw new Error(`Weak password: ${problems.join(" ")}`);
  const existing = await db.user.findUnique({ where: { email } });
  const id = existing?.id ?? randomBytes(16).toString("hex");
  await db.$transaction(async (tx) => {
    if (!existing) await tx.user.create({ data: { id, name, email, emailVerified: true } });
    const hash = await hashPassword(password);
    const account = await tx.account.findFirst({ where: { userId: id, providerId: "credential" } });
    if (account) await tx.account.update({ where: { id: account.id }, data: { password: hash } });
    else await tx.account.create({ data: { id: randomBytes(16).toString("hex"), accountId: id, providerId: "credential", userId: id, password: hash } });
    await tx.userRole.upsert({ where: { userId_roleKey: { userId: id, roleKey: "SUPER_ADMIN" } }, create: { userId: id, roleKey: "SUPER_ADMIN" }, update: {} });
    await tx.auditLog.create({ data: { action: "user.bootstrap_super_admin", targetType: "user", targetId: id, actorRoles: ["SYSTEM"] } });
  });
  console.log(`Super Admin ready: ${email}`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
