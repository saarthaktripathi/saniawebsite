import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHero } from "@/components/content/page-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { getPublishedPost } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl, LEGAL_NAME } from "@/lib/site";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await getPublishedPost(slug);
  if (!p) return { robots: { index: false } };
  return pageMetadata(`/insights/${slug}`, { title: p.title, description: p.excerpt }, { type: "article" });
}

export default async function InsightArticle({ params }: Props) {
  const { slug } = await params;
  const p = await getPublishedPost(slug);
  if (!p) notFound();
  const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(p.publishedAt);
  return (
    <>
      <PageHero
        crumbs={[
          { label: "Insights", href: "/insights" },
          { label: p.title, href: `/insights/${p.slug}` },
        ]}
        eyebrow={`${date} · ${p.authorName}`}
        title={p.title}
        lead={p.excerpt}
      />
      <article className="container-brand py-12">
        {/* Body is stored as plain text and rendered as text — never as HTML. */}
        <div className="max-w-3xl space-y-5 text-body text-fg-soft">
          {p.body.split(/\n{2,}/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
        {p.sources.length > 0 && (
          <section aria-labelledby="sources" className="mt-10 max-w-3xl">
            <h2 id="sources" className="text-h4 font-bold">
              Sources
            </h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-small">
              {p.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-accent underline">
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-10">
          <Link href="/insights" className="font-bold text-accent underline">
            ← All insights
          </Link>
        </p>
      </article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: p.title,
          datePublished: p.publishedAt.toISOString(),
          author: { "@type": "Person", name: p.authorName },
          publisher: { "@type": "Organization", name: LEGAL_NAME },
          mainEntityOfPage: absoluteUrl(`/insights/${p.slug}`),
        }}
      />
    </>
  );
}
