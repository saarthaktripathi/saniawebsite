/**
 * Server-rendered JSON-LD. Data comes only from code/config (never user input); `<` is escaped
 * so a value can never terminate the script element.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
