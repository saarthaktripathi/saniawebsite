import { insightsIntro } from "@/content/corporate";
import { PageHero } from "@/components/content/page-hero";
import { LinkCard } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { getPublishedPosts } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata() {
  const posts = await getPublishedPosts(1);
  // An empty listing is not indexed (DEV-034: no empty or invented articles).
  return pageMetadata("/insights", { title: insightsIntro.title, description: insightsIntro.metaDescription }, { noindex: posts.length === 0 });
}

export default async function InsightsPage() {
  const posts = await getPublishedPosts();
  const fmt = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
  return (
    <>
      <PageHero crumbs={[{ label: "Insights", href: "/insights" }]} eyebrow={insightsIntro.eyebrow} title={insightsIntro.title} lead={insightsIntro.lead} />
      <div className="container-brand py-12">
        {posts.length === 0 ? (
          <Notice title="No articles published yet">Insights are published only after editorial review. Please check back later.</Notice>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <LinkCard href={`/insights/${p.slug}`} title={p.title} body={p.excerpt} meta={<span className="text-caption text-fg-muted">{fmt.format(p.publishedAt)}</span>} cta="Read article" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
