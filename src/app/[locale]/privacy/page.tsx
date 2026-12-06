import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Stack } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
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
    <Container size="narrow" className="py-10">
      <Stack gap="large">
        <PageHeader
          overline={copy.privacy.overline}
          title={copy.privacy.title}
          description={copy.privacy.description}
          actions={<Badge variant="warning">{copy.brand.draftBadge}</Badge>}
        />

        <Alert variant="warning">{copy.privacy.description}</Alert>

        <Stack gap="medium">
          {copy.privacy.sections.map((section) => (
            <Card key={section.title}>
              <CardHeader>
                <CardTitle>{section.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="type-body-md text-foreground-secondary">{section.body}</p>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Stack>
    </Container>
  );
}
