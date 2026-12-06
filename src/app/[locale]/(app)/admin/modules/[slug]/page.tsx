import { ArrowLeft, Layers } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, Badge, Button, Card, CardContent } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { getPlannedAdminModuleBySlug } from "@/modules/admin";

export const dynamic = "force-dynamic";

interface PlannedModulePageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: PlannedModulePageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const mod = getPlannedAdminModuleBySlug(slug);
  if (!mod) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${locale === "ar" ? mod.titleAr : mod.titleEn} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminPlannedModulePage({ params }: PlannedModulePageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const mod = getPlannedAdminModuleBySlug(slug);
  if (!mod) notFound();

  const copy = getAdminCopy(locale);
  const title = locale === "ar" ? mod.titleAr : mod.titleEn;
  const description = locale === "ar" ? mod.descriptionAr : mod.descriptionEn;
  const phaseLabel = locale === "ar" ? mod.phaseLabelAr : mod.phaseLabelEn;

  return (
    <div className="mx-auto max-w-3xl py-6">
      <Card className="border-brand-accent/35 overflow-hidden">
        <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center sm:p-12">
          <span className="border-brand-accent/40 bg-surface-accent text-brand-primary flex h-14 w-14 items-center justify-center rounded-2xl border">
            <Layers className="h-6 w-6" aria-hidden="true" />
          </span>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant={mod.status === "coming_soon" ? "neutral" : "accent"}>
              {mod.status === "coming_soon"
                ? copy.placeholder.comingSoonStatus
                : copy.placeholder.plannedStatus}
            </Badge>
            <Badge variant="primary">
              {copy.placeholder.expectedPhaseLabel}: {phaseLabel}
            </Badge>
          </div>

          <h1 className="type-h1 text-brand-primary">{title}</h1>
          <p className="type-body-lg text-muted-foreground max-w-xl">{description}</p>

          <Alert variant="info" className="mt-2 max-w-xl text-start">
            {copy.placeholder.noFakeDataNote}
          </Alert>

          <Button
            asChild
            variant="primary"
            leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
            className="mt-2"
          >
            <Link href={`/${locale}/admin`}>{copy.placeholder.returnOverview}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
