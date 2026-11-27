import "server-only";
import { env } from "@/lib/env";
import { hashIdentifier } from "./crypto";

export interface RequestContext {
  requestId: string;
  ipHash: string | null;
}

/**
 * Client IP. X-Forwarded-For is honoured only when TRUST_PROXY=true (i.e. behind a proxy that
 * overwrites it); otherwise it is attacker-controlled and ignored.
 */
export function clientIp(headers: Headers): string | null {
  if (env().TRUST_PROXY) {
    const xff = headers.get("x-forwarded-for");
    if (xff) return xff.split(",")[0]!.trim() || null;
    const real = headers.get("x-real-ip");
    if (real) return real.trim();
  }
  return null;
}

export function requestContext(headers: Headers): RequestContext {
  const ip = clientIp(headers);
  const incoming = headers.get("x-request-id");
  const requestId = incoming && /^[a-zA-Z0-9-]{8,64}$/.test(incoming) ? incoming : crypto.randomUUID();
  return { requestId, ipHash: ip ? hashIdentifier(ip) : null };
}

/** Same-origin check for state-changing requests (CSRF defence in depth for JSON APIs). */
export function isSameOrigin(headers: Headers, siteOrigin: string): boolean {
  const origin = headers.get("origin");
  if (origin) return origin === siteOrigin;
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin";
  // Non-browser clients send neither header; they cannot carry a victim's cookies.
  return true;
}
