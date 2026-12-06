import { ExternalLink, Handshake } from "lucide-react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui";
import { getApprovedPartners, getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

interface PartnersPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PartnersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/partners",
    title: copy.partners.title,
    description: copy.partners.description,
  });
}

export default async function PartnersPage({ params }: PartnersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const partners = getApprovedPartners();

  return (
    <Container size="dashboard" className="py-10">
      <Stack gap="large">
        <PageHeader
          overline={copy.partners.overline}
          title={copy.partners.title}
          description={copy.partners.description}
        />

        {partners.length === 0 ? (
          <EmptyState
            icon={<Handshake className="h-5 w-5" />}
            title={copy.partners.emptyTitle}
            description={copy.partners.emptyDescription}
          />
        ) : (
          <Grid cols={3} gap="medium">
            {partners.map((partner) => (
              <Card key={partner.id} className="flex flex-col">
                <CardHeader>
                  <CardTitle>{partner.name[locale]}</CardTitle>
                </CardHeader>
                {partner.description ? (
                  <CardContent className="flex-1">
                    <p className="type-body-sm text-muted-foreground">
                      {partner.description[locale]}
                    </p>
                  </CardContent>
                ) : null}
                {partner.websiteUrl ? (
                  <CardFooter className="justify-start">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      trailingIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      <a
                        href={partner.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${copy.partners.visitWebsite}: ${partner.name[locale]}`}
                      >
                        {copy.partners.visitWebsite}
                      </a>
                    </Button>
                  </CardFooter>
                ) : null}
              </Card>
            ))}
          </Grid>
        )}
      </Stack>
    </Container>
  );
}
