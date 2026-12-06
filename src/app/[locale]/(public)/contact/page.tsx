import { ExternalLink, Mail, MapPin, MessageSquare } from "lucide-react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { getContactChannels, getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { ContactForm } from "./_components/contact-form";

interface ContactPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/contact",
    title: copy.contact.title,
    description: copy.contact.description,
  });
}

export default async function ContactPage({ params }: ContactPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const channels = getContactChannels();
  const hasChannels =
    Boolean(channels.email) ||
    Boolean(channels.telegramUrl) ||
    Boolean(channels.location) ||
    channels.socialLinks.length > 0;

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.contact.overline}
        title={copy.contact.title}
        description={copy.contact.description}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          <Grid cols="detail-aside" gap="large">
            <Card className="overflow-hidden">
              <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <span className="border-brand-accent/35 bg-surface-accent text-brand-primary flex h-9 w-9 items-center justify-center rounded-lg border">
                    <MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <CardTitle>{copy.contact.formTitle}</CardTitle>
                </div>
                <CardDescription>{copy.contact.formDescription}</CardDescription>
              </CardHeader>
              <CardContent>
                <ContactForm locale={locale} copy={copy.contact} />
              </CardContent>
            </Card>

            <Card className="h-fit overflow-hidden">
              <div aria-hidden="true" className="bg-brand-primary h-1 w-full" />
              <CardHeader>
                <CardTitle>{copy.contact.channelsTitle}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                {!hasChannels ? (
                  <p className="type-body-sm text-muted-foreground">{copy.contact.channelsEmpty}</p>
                ) : (
                  <>
                    {channels.email ? (
                      <a
                        href={`mailto:${channels.email}`}
                        className="text-brand-primary hover:text-accent-text inline-flex items-center gap-2 font-medium"
                      >
                        <Mail className="text-accent-text h-4 w-4" aria-hidden="true" />
                        <span>{channels.email}</span>
                      </a>
                    ) : null}
                    {channels.location ? (
                      <p className="text-brand-secondary inline-flex items-center gap-2">
                        <MapPin className="text-accent-text h-4 w-4" aria-hidden="true" />
                        <span>{channels.location[locale]}</span>
                      </p>
                    ) : null}
                    {channels.socialLinks.map((social) => (
                      <a
                        key={social.id}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-primary hover:text-accent-text inline-flex items-center gap-1.5 font-medium"
                      >
                        <span>{social.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Container>
      </section>
    </div>
  );
}
