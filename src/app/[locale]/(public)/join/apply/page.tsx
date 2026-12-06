import { ArrowLeft } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { Alert, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getActivePublicRecruitmentCycle } from "@/modules/recruitment-server";
import { PublicApplyForm } from "./_components/apply-form";

export const dynamic = "force-dynamic";

interface ApplyPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ApplyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return buildPublicMetadata({
    locale,
    path: "/join/apply",
    title: locale === "ar" ? "تقديم طلب الانضمام" : "Apply to ROBO",
    description:
      locale === "ar"
        ? "استمارة التقديم الرسمية للانضمام إلى مجتمع ROBO."
        : "Official recruitment application form for joining the ROBO community.",
  });
}

export default async function PublicApplyPage({ params }: ApplyPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const active = await getActivePublicRecruitmentCycle();

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={isAr ? "التقديم الرسمي" : "Official Recruitment"}
        title={
          active
            ? isAr
              ? active.cycle.titleAr
              : active.cycle.titleEn
            : isAr
              ? "التقديم مغلق حالياً"
              : "Recruitment Currently Closed"
        }
        description={
          active
            ? isAr
              ? (active.cycle.descriptionAr ?? "املأ الاستمارة التالية للتقديم في الدورة المفتوحة.")
              : (active.cycle.descriptionEn ??
                "Complete the application form below to apply to the open recruitment cycle.")
            : isAr
              ? "لا توجد دورة تقديم مفتوحة حالياً. تابع قنوات ROBO الرسمية لمعرفة موعد الدورة القادمة."
              : "No recruitment cycle is currently open. Follow official ROBO channels for the next opening."
        }
      />

      <section className="bg-background py-14 sm:py-16">
        <Container size="narrow">
          <div className="mb-6">
            <Button asChild variant="ghost" size="sm">
              <Link href={`/${locale}/join`}>
                <ArrowLeft className="me-1 h-4 w-4 rtl:rotate-180" />
                {isAr ? "العودة إلى صفحة الانضمام" : "Back to Join ROBO"}
              </Link>
            </Button>
          </div>

          {active ? (
            <Card>
              <CardHeader>
                <CardTitle>{isAr ? "استمارة التقديم" : "Application Form"}</CardTitle>
              </CardHeader>
              <CardContent>
                <PublicApplyForm
                  locale={locale}
                  cycleId={active.cycle.id}
                  committees={active.committees}
                />
              </CardContent>
            </Card>
          ) : (
            <Alert variant="info">
              {isAr
                ? "بوابة التقديم مغلقة حالياً. عند فتح دورة تقديم جديدة، ستتمكن من التقديم مباشرة من هذه الصفحة."
                : "Applications are currently closed. When a new recruitment cycle opens, you will be able to apply directly from this page."}
            </Alert>
          )}
        </Container>
      </section>
    </div>
  );
}
