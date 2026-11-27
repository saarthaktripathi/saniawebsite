import type { Metadata } from "next";

// Admin pages carry a per-request nonce CSP (proxy.ts). Next.js can only stamp that nonce on its
// scripts when the page is rendered per request, so NO admin page may be prerendered: a static
// /admin/login had every script blocked in production and the sign-in form never hydrated.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Sania Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-athens">{children}</div>;
}
