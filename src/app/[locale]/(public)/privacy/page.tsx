import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Stack } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

interface PrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/privacy",
    title: copy.privacy.title,
    description: copy.privacy.description,
  });
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.privacy.overline}
        title={copy.privacy.title}
        description={copy.privacy.description}
        actions={<Badge variant="warning">{copy.brand.draftBadge}</Badge>}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="narrow">
          <Stack gap="large">
            <Alert variant="warning">{copy.privacy.description}</Alert>

            <Stack gap="medium">
              {copy.privacy.sections.map((section) => (
                <Card key={section.title}>
                  <CardHeader>
                    <CardTitle>{section.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="type-body-md text-muted-foreground">{section.body}</p>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Stack>
        </Container>
      </section>
    </div>
  );
}
