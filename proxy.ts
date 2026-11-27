import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Edge of the request pipeline for /admin and /api:
 * - assigns a request/correlation id;
 * - sets a strict per-request nonce CSP on admin pages (they are always dynamic);
 * - optimistic redirect to the login page when no session cookie exists.
 * Real authorization happens server-side in every admin page, action and API handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestId = crypto.randomUUID();
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const publicAdmin = ["/admin/login", "/admin/reset-password", "/admin/forgot-password"].some((p) => pathname.startsWith(p));

  if (isAdminPage && !publicAdmin && !getSessionCookie(request, { cookiePrefix: "sjb" })) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  let csp: string | null = null;
  if (isAdminPage) {
    const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
    const dev = process.env.NODE_ENV === "development";
    csp = [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("x-request-id", requestId);
  if (csp) {
    response.headers.set("Content-Security-Policy", csp);
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  if (pathname.startsWith("/api/")) {
    response.headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    response.headers.set("X-Robots-Tag", "noindex");
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: "/(admin|api)/:path*",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
    "/admin",
  ],
};
