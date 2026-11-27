/**
 * Structured JSON logger. Values under sensitive keys are redacted so that passwords, tokens,
 * contact details and form contents never reach log storage (DEV-068, V3-097).
 */
const SENSITIVE = /pass(word)?|secret|token|authorization|cookie|session|email|phone|name|message|details|body|address|otp|code|key/i;
const ALLOW = new Set(["requestId", "reference", "formKey", "status", "department", "outboxId", "type", "attempts", "durationMs", "path", "provider", "action", "count"]);

function redact(value: unknown, depth = 0): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message.slice(0, 500), code: (value as { code?: unknown }).code };
  }
  if (depth > 4 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = !ALLOW.has(k) && SENSITIVE.test(k) ? "[redacted]" : redact(v, depth + 1);
  }
  return out;
}

type Level = "debug" | "info" | "warn" | "error";

function write(level: Level, event: string, data?: Record<string, unknown>) {
  if (level === "debug" && process.env.NODE_ENV === "production") return;
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...(redact(data ?? {}) as object) });
  if (level === "error" || level === "warn") console.error(line);
  else console.log(line);
}

export const logger = {
  debug: (event: string, data?: Record<string, unknown>) => write("debug", event, data),
  info: (event: string, data?: Record<string, unknown>) => write("info", event, data),
  warn: (event: string, data?: Record<string, unknown>) => write("warn", event, data),
  error: (event: string, data?: Record<string, unknown>) => write("error", event, data),
};

export { redact as redactForLog };
