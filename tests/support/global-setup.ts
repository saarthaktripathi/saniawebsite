import "dotenv/config";
import { execSync } from "node:child_process";

/** Applies migrations and reference data to the dedicated test database. */
export default function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !/sania_test/.test(url)) throw new Error("TEST_DATABASE_URL must point at a sania_test database.");
  const env = { ...process.env, DATABASE_URL: url };
  execSync("npx prisma migrate reset --force", { env, stdio: "inherit" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });
}
