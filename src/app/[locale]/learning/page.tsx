import { BookOpen } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

interface LearningComingSoonProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LearningComingSoonProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/learning",
    title: `${copy.nav.learning} — ${copy.brand.comingSoonBadge}`,
    description: copy.learning.description,
  });
}

export default async function LearningComingSoonPage({ params }: LearningComingSoonProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);

  return (
    <Container size="narrow" className="py-16">
      <Card className="p-8 text-center sm:p-12">
        <CardContent className="flex flex-col items-center gap-4 p-0">
          <span className="border-brand-accent/40 bg-surface-accent text-brand-primary flex h-12 w-12 items-center justify-center rounded-full border">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <Badge variant="info">{copy.brand.comingSoonBadge}</Badge>
          <p className="type-overline text-muted-foreground">{copy.learning.overline}</p>
          <h1 className="type-h1 text-foreground">{copy.learning.title}</h1>
          <p className="type-body-lg text-foreground-secondary max-w-xl">
            {copy.learning.description}
          </p>
          <p className="type-caption text-muted-foreground">{copy.learning.note}</p>
          <Button asChild variant="primary" className="mt-2">
            <Link href={`/${locale}/activities`}>{copy.learning.cta}</Link>
          </Button>
        </CardContent>
      </Card>
    </Container>
  );
}
