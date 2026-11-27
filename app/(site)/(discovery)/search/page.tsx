import { PageHero } from "@/components/content/page-hero";
import { SearchBox } from "@/components/search/search-box";
import { buildSearchIndex } from "@/lib/search-index";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata("/search", { title: "Search", description: "Search Sania Job Bowl services, guides, FAQs and partnerships." }, { noindex: true });
}

export default function SearchPage() {
  return (
    <>
      <PageHero crumbs={[{ label: "Search", href: "/search" }]} title="Search Sania" lead="Find services, detailed guides, FAQs, partnerships and enquiry forms." />
      <div className="container-brand py-10 md:py-14">
        <SearchBox index={buildSearchIndex()} />
      </div>
    </>
  );
}
