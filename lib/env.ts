import "server-only";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SITE_URL: z.url().default("http://localhost:3000"),
  RELEASE_STAGE: z.enum(["preview", "production"]).default("preview"),
  SITE_INDEXING: z.enum(["enabled", "disabled"]).default("disabled"),
  DATABASE_URL: z.string().min(1),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
  BETTER_AUTH_SECRET: z.string().min(32),
  MFA_REQUIRED: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  HASH_PEPPER: z.string().min(16),
  TRUST_PROXY: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  EMAIL_PROVIDER: z.enum(["none", "console", "smtp"]).default("none"),
  SMTP_URL: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  OPS_ALERT_EMAIL: z.string().optional(),
  OUTBOX_WORKER_SECRET: z.string().min(32).optional(),
  WEBHOOK_SECRET_EMAIL: z.string().optional(),
  STORAGE_DRIVER: z.enum(["local"]).default("local"),
  UPLOAD_DIR: z.string().default(".data/uploads"),
  CLAMAV_HOST: z.string().optional(),
  CLAMAV_PORT: z.coerce.number().int().default(3310),
  AI_PROVIDER: z.enum(["none", "anthropic"]).default("none"),
  ANTHROPIC_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default("claude-opus-5-5"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Parsed lazily so that `next build` does not require runtime secrets. */
export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(
    Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v === "" ? undefined : v])),
  );
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${fields}. See .env.example.`);
  }
  if (parsed.data.NODE_ENV === "production" && parsed.data.BETTER_AUTH_SECRET.startsWith("replace-")) {
    throw new Error("BETTER_AUTH_SECRET still has the example value.");
  }
  cached = parsed.data;
  return cached;
}

/** For tests that change process.env between cases. */
export function resetEnvCache(): void {
  cached = undefined;
}
