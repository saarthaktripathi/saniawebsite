import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { FlowFieldBackground } from "@/components/motion/flow-field-background";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { isPreview } from "@/lib/site";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    // The public site is dark: .theme-night switches the semantic colour tokens (globals.css).
    <div className="theme-night relative isolate min-h-screen">
      <FlowFieldBackground />
      <a href="#main" className="sr-only z-50 rounded-control bg-ink px-4 py-3 font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to main content
      </a>
      {isPreview() && (
        <div role="region" aria-label="Pre-release notice" className="bg-atlantis text-ink">
          <p className="container-brand py-2 text-caption font-semibold">
            Pre-release preview: content, service availability and legal notices are pending business and legal approval. Enquiries are stored securely.
          </p>
        </div>
      )}
      <SiteHeader />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        {children}
      </main>
      <SiteFooter />
      <RevealObserver />
    </div>
  );
}
