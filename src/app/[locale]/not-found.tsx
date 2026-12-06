import Link from "next/link";
import { Container } from "@/components/layouts";
import { Button } from "@/components/ui";
import { getPublicCopy } from "@/content/public";
import { DEFAULT_LOCALE } from "@/i18n";

export default function LocaleNotFound() {
  const copy = getPublicCopy(DEFAULT_LOCALE);

  return (
    <Container size="narrow" className="py-20">
      <section className="flex flex-col items-start gap-4">
        <p className="type-mono text-muted-foreground">{copy.notFound.code}</p>
        <h1 className="type-h1 text-foreground">{copy.notFound.title}</h1>
        <p className="type-body-md text-muted-foreground">{copy.notFound.description}</p>
        <Button asChild variant="primary" className="mt-2">
          <Link href={`/${DEFAULT_LOCALE}`}>{copy.notFound.backHome}</Link>
        </Button>
      </section>
    </Container>
  );
}
