import { notFound } from "next/navigation";
import { VERTICAL_ORDER, verticals } from "@/config/verticals";
import { isVerticalKey, verticalContent } from "@/content/verticals";
import { TopicPage } from "@/components/verticals/topic-page";
import { getContentOverride } from "@/lib/public-data";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const dynamicParams = false;

export function generateStaticParams() {
  return VERTICAL_ORDER.flatMap((vertical) => verticalContent[vertical].topics.map((t) => ({ vertical, topic: t.slug })));
}

type Props = { params: Promise<{ vertical: string; topic: string }> };

function resolve(vertical: string, topic: string) {
  if (!isVerticalKey(vertical)) return null;
  const c = verticalContent[vertical];
  const t = c.topics.find((x) => x.slug === topic);
  return t ? { c, t } : null;
}

export async function generateMetadata({ params }: Props) {
  const { vertical, topic } = await params;
  const r = resolve(vertical, topic);
  if (!r) return {};
  return pageMetadata(`/verticals/${vertical}/${topic}`, {
    title: `${r.t.title} — ${verticals[r.c.key].name}`,
    description: r.t.metaDescription,
  });
}

export default async function VerticalTopicPage({ params }: Props) {
  const { vertical, topic } = await params;
  const r = resolve(vertical, topic);
  if (!r) notFound();
  const override = await getContentOverride(`/verticals/${vertical}/${topic}`);
  return <TopicPage c={r.c} topic={r.t} title={override.title || r.t.title} lead={override.lead || r.t.summary} />;
}
