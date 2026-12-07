import { ArrowLeft } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent } from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { cmsPageContentSchema, getAdminCmsPageDetail } from "@/modules/cms-server";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; pageKey: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "CMS Draft Preview — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminCmsPreviewPage({ params }: PageProps) {
  const { locale, pageKey } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/cms/preview/${pageKey}`);

  const detail = await getAdminCmsPageDetail(authCtx, pageKey);
  if (!detail.page) notFound();

  const raw = isAr ? detail.page.draftContentAr : detail.page.draftContentEn;
  const parsed = cmsPageContentSchema.safeParse(raw);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${locale}/admin/cms`}>
            <ArrowLeft className="me-1 h-4 w-4 rtl:rotate-180" />
            {isAr ? "العودة إلى CMS" : "Back to CMS"}
          </Link>
        </Button>
      </div>

      <Alert variant="info">
        {isAr
          ? "معاينة محمية للمسودة (غير مفهرسة لمحركات البحث)."
          : "Protected Draft Preview — authenticated only, noindex enforced."}
      </Alert>

      <PageHeader
        title={`Preview: ${detail.page.pageKey}`}
        actions={<Badge variant="accent">{detail.page.status}</Badge>}
      />

      {parsed.success && parsed.data.blocks.length > 0 ? (
        parsed.data.blocks.map((block, idx) => (
          <Card key={idx}>
            <CardContent className="pt-6">
              {block.type === "HERO" ? (
                <>
                  <h2 className="type-heading-lg text-brand-primary">{block.heading}</h2>
                  <p className="text-brand-secondary mt-2">{block.body}</p>
                </>
              ) : block.type === "HEADING" ? (
                <h2 className="type-heading-md text-brand-primary">{block.text}</h2>
              ) : block.type === "PARAGRAPH" ? (
                <p className="text-brand-secondary">{block.text}</p>
              ) : (
                <pre className="text-xs">{JSON.stringify(block, null, 2)}</pre>
              )}
            </CardContent>
          </Card>
        ))
      ) : (
        <Alert variant="info">
          {isAr ? "لا توجد كتل محتوى في هذه المسودة بعد." : "No content blocks in this draft yet."}
        </Alert>
      )}
    </div>
  );
}
