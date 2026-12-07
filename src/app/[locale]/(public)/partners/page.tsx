import { ExternalLink, Handshake } from "lucide-react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { EmptyState } from "@/components/shared";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui";
import { getApprovedPartners, getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicPublishedPartnersFromDb } from "@/modules/cms-server";

export const dynamic = "force-dynamic";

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
  const dbPartners = await getPublicPublishedPartnersFromDb();
  const staticPartners = getApprovedPartners();
  const partners = [
    ...dbPartners.map((p) => ({
      id: p.id,
      name: { en: p.nameEn, ar: p.nameAr },
      ...(p.descriptionEn || p.descriptionAr
        ? { description: { en: p.descriptionEn ?? "", ar: p.descriptionAr ?? "" } }
        : {}),
      ...(p.websiteUrl ? { websiteUrl: p.websiteUrl } : {}),
    })),
    ...staticPartners,
  ];

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.partners.overline}
        title={copy.partners.title}
        description={copy.partners.description}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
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
                    <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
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
        </Container>
      </section>
    </div>
  );
}
