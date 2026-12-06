import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { getCommittees, getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { CommitteesExplorer } from "./_components/committees-explorer";

interface CommitteesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: CommitteesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/committees",
    title: copy.committees.title,
    description: copy.committees.description,
  });
}

export default async function CommitteesPage({ params }: CommitteesPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const committees = getCommittees();

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.committees.overline}
        title={copy.committees.title}
        description={copy.committees.description}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          <CommitteesExplorer committees={committees} locale={locale} copy={copy.committees} />
        </Container>
      </section>
    </div>
  );
}
