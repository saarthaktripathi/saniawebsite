import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { db } from "@/lib/database/client";
import { env } from "@/lib/env";
import { siteUrl } from "@/lib/site";
import { recordAudit } from "@/lib/audit";
import { requestContext } from "@/lib/security/request";
import { logger } from "@/lib/logging/logger";
import { hashPassword, verifyPassword } from "./password";

export const SESSION_HOURS = 8;
export const COOKIE_PREFIX = "sjb";

function createAuth() {
  return betterAuth({
    appName: "Sania Job Bowl Admin",
    baseURL: siteUrl(),
    basePath: "/api/auth",
    secret: env().BETTER_AUTH_SECRET,
    trustedOrigins: [siteUrl()],
    database: prismaAdapter(db, { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      // Admin accounts are created by authorized administrators only (lib/admin/users.ts).
      disableSignUp: true,
      // Verified through the emailed set-password link before first sign-in.
      requireEmailVerification: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      password: { hash: hashPassword, verify: verifyPassword },
      // Single-use, expiring token; delivered through the audited outbox, never logged.
      sendResetPassword: async ({ user, url }) => {
        await db.outboxMessage.create({
          data: { type: "auth.password_reset", idempotencyKey: `reset:${user.id}:${Date.now()}`, payload: { to: user.email, name: user.name, url } },
        });
      },
      onPasswordReset: async ({ user }) => {
        // Completing the emailed link proves control of the mailbox.
        await db.user.update({ where: { id: user.id }, data: { emailVerified: true } });
        await recordAudit({ id: user.id, roles: [] }, null, { action: "auth.password_reset", targetType: "user", targetId: user.id });
      },
    },
    user: {
      additionalFields: {
        isActive: { type: "boolean", required: false, input: false, defaultValue: true },
      },
    },
    session: {
      expiresIn: SESSION_HOURS * 3600,
      updateAge: 3600,
      freshAge: 15 * 60,
    },
    rateLimit: {
      enabled: process.env.AUTH_RATE_LIMIT_DISABLED !== "1",
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/two-factor/verify-totp": { window: 60, max: 5 },
        "/two-factor/verify-backup-code": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/reset-password": { window: 300, max: 5 },
        "/change-password": { window: 60, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: siteUrl().startsWith("https://"),
      cookiePrefix: COOKIE_PREFIX,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      ipAddress: { ipAddressHeaders: env().TRUST_PROXY ? ["x-forwarded-for"] : [] },
    },
    databaseHooks: {
      session: {
        create: {
          // Disabled accounts cannot obtain sessions even with a valid password.
          before: async (session) => {
            const user = await db.user.findUnique({ where: { id: session.userId }, select: { isActive: true } });
            if (!user?.isActive) return false;
          },
          after: async (session) => {
            await db.user.update({ where: { id: session.userId }, data: { lastLoginAt: new Date() } });
          },
        },
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email" && ctx.path !== "/two-factor/verify-totp" && ctx.path !== "/sign-out") return;
        try {
          const reqCtx = requestContext(ctx.headers ?? new Headers());
          const newSession = ctx.context.newSession;
          if (ctx.path === "/sign-out") return;
          if (newSession) {
            await recordAudit({ id: newSession.user.id, roles: [] }, reqCtx, {
              action: ctx.path === "/sign-in/email" ? "auth.login.success" : "auth.mfa.success",
              targetType: "user",
              targetId: newSession.user.id,
            });
            return;
          }
          const returned = ctx.context.returned as { twoFactorRedirect?: boolean } | undefined;
          if (returned && typeof returned === "object" && "twoFactorRedirect" in returned) return; // MFA pending
          const email = typeof ctx.body?.email === "string" ? ctx.body.email.toLowerCase().slice(0, 254) : null;
          const user = email ? await db.user.findUnique({ where: { email }, select: { id: true } }) : null;
          await recordAudit(user ? { id: user.id, roles: [] } : null, reqCtx, {
            action: ctx.path === "/sign-in/email" ? "auth.login.failure" : "auth.mfa.failure",
            targetType: "user",
            targetId: user?.id,
            outcome: "FAILURE",
            // Unknown emails are not stored (avoids recording typos or third-party addresses).
            metadata: { knownAccount: Boolean(user) },
          });
        } catch (err) {
          logger.error("auth.audit_failed", { err });
        }
      }),
    },
    plugins: [twoFactor({ issuer: "Sania Job Bowl Admin" }), nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;

declare global {
  var __auth: Auth | undefined;
}

/** Lazily constructed so builds do not require runtime secrets. */
export function getAuth(): Auth {
  globalThis.__auth ??= createAuth();
  return globalThis.__auth;
}
