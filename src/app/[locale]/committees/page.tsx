import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Stack } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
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
    <Container size="dashboard" className="py-10">
      <Stack gap="large">
        <PageHeader
          overline={copy.committees.overline}
          title={copy.committees.title}
          description={copy.committees.description}
        />

        <CommitteesExplorer committees={committees} locale={locale} copy={copy.committees} />
      </Stack>
    </Container>
  );
}
