import type { NextConfig } from "next";
import { LEGACY_REDIRECTS } from "./config/routes";

const isProd = process.env.NODE_ENV === "production";
// HSTS and upgrade-insecure-requests only make sense when the site is really served over HTTPS.
// Tying them to NODE_ENV alone broke a local production run on http://localhost.
const isHttps = (process.env.SITE_URL ?? "").startsWith("https://");

/**
 * Public pages are statically generated (ISR), so their CSP cannot carry per-request nonces.
 * React escapes all rendered text and no user HTML is ever rendered, so 'unsafe-inline' for
 * scripts is accepted here for Next.js hydration payloads (documented in docs/security.md).
 * /admin and /api responses receive a strict nonce-based CSP from proxy.ts instead.
 */
const publicCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isHttps ? ["upgrade-insecure-requests"] : []),
].join("; ");

const commonHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Geolocation is allowed for this origin only (optional city finder); everything else is off.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isHttps ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@node-rs/argon2", "pg", "embedded-postgres", "nodemailer"],
  images: { formats: ["image/avif", "image/webp"] },
  // The persistent dev cache (Next 16.4) drifts out of sync and makes `next dev` answer every
  // page load with "HMR hash mismatch", reloading the browser in a loop. Dev only; builds still cache.
  experimental: { turbopackFileSystemCacheForDev: false },
  async headers() {
    return [
      { source: "/:path*", headers: commonHeaders },
      { source: "/((?!admin|api).*)", headers: [{ key: "Content-Security-Policy", value: publicCsp }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
  async redirects() {
    return LEGACY_REDIRECTS.map((r) => ({ ...r, permanent: true }));
  },
};

export default nextConfig;
