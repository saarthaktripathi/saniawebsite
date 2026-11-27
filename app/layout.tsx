import type { Metadata, Viewport } from "next";
import { Urbanist } from "next/font/google";
import { indexingEnabled, siteUrl, SITE_NAME } from "@/lib/site";
import "./globals.css";

// Self-hosted at build time by next/font: no runtime requests to Google.
const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-urbanist",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME} — Empowering Jobs. Enabling Growth.`, template: `%s | ${SITE_NAME}` },
  description:
    "Sania Job Bowl connects people and companies through hiring, skilling, payroll and placement — one company, seven specialized verticals, one connected ecosystem.",
  applicationName: SITE_NAME,
  robots: indexingEnabled() ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { siteName: SITE_NAME, locale: "en_IN", type: "website" },
  twitter: { card: "summary" },
};

export const viewport: Viewport = {
  themeColor: "#2E3A97",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={urbanist.variable}>
      <body>{children}</body>
    </html>
  );
}
