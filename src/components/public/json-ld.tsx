export interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Renders XSS-safe JSON-LD structured data per Next.js 16 documentation
 * (escaping `<` to `\u003c`).
 */
export function JsonLd({ data }: JsonLdProps) {
  const serialized = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialized }} />;
}
