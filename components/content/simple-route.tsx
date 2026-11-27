import type { ReactNode } from "react";
import type { SimplePage } from "@/content/types";
import type { Crumb } from "@/components/navigation/breadcrumbs";
import { LEGAL_DRAFT_NOTICE } from "@/content/legal";
import { getContentOverride } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { SimplePageView } from "./simple-page";

type Slot = () => ReactNode | Promise<ReactNode>;

/**
 * Builds metadata + page for a route rendered from a SimplePage content object. Keeps each
 * route file to a few declarative lines while allowing data-driven slots before/after content.
 */
export function simpleRoute(
  path: string,
  page: SimplePage,
  crumbs: Crumb[],
  opts: { legal?: boolean; noindex?: boolean; before?: Slot; after?: Slot; hideCta?: boolean } = {},
) {
  async function generateMetadata() {
    return pageMetadata(path, { title: page.title, description: page.metaDescription }, { noindex: opts.noindex });
  }
  async function Page() {
    const [override, before, after] = await Promise.all([getContentOverride(path), opts.before?.(), opts.after?.()]);
    return (
      <SimplePageView
        page={page}
        crumbs={crumbs}
        override={override}
        notice={opts.legal ? { tone: "caution", title: "Draft for legal review", body: LEGAL_DRAFT_NOTICE } : undefined}
        before={before}
        after={after}
        hideCta={opts.hideCta}
      />
    );
  }
  return { generateMetadata, Page };
}
