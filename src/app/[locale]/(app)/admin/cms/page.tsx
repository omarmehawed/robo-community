import { ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAdminCmsDashboardData } from "@/modules/cms-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import {
  CmsPageEditorDialog,
  CmsStatusTransitionForm,
  CreatePartnerDialog,
  NavigationConfigForm,
  PartnerStatusButton,
  RestoreRevisionButton,
  UploadMediaDialog,
} from "./_components/cms-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة المحتوى (CMS) — إدارة روبو" : "CMS — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminCmsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/cms`);

  if (!hasPermission(authCtx, PERMISSIONS.CMS_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض نظام إدارة المحتوى."
            : "You do not have permission to view CMS."}
        </Alert>
      </div>
    );
  }

  const data = await getAdminCmsDashboardData(authCtx);
  const canEdit = hasPermission(authCtx, PERMISSIONS.CMS_PAGES_EDIT);
  const canPublish = hasPermission(authCtx, PERMISSIONS.CMS_PAGES_PUBLISH);
  const canRestore = hasPermission(authCtx, PERMISSIONS.CMS_REVISIONS_RESTORE);
  const canMedia = hasPermission(authCtx, PERMISSIONS.CMS_MEDIA_MANAGE);
  const canNav = hasPermission(authCtx, PERMISSIONS.CMS_NAVIGATION_MANAGE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "نظام إدارة المحتوى (CMS)" : "Content Management System (CMS)"}
        description={
          isAr
            ? "إدارة المحتوى التحريري للموقع العام والترجمة وبيانات SEO والشركاء ومكتبة الوسائط مع الحفاظ على ملكية الوحدات المتخصصة."
            : "Structured bilingual editorial CMS, localization checks, SEO, Partners, Media Library, and immutable revisions — preserving specialized module ownership."
        }
      />

      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "الصفحات المنشورة / المسودات" : "Published / Drafts"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">
              {data.stats.publishedPages} / {data.stats.draftPages}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "بانتظار المراجعة" : "Awaiting Review"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.awaitingReview}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "ترجمات ناقصة" : "Missing Translations"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-secondary">{data.stats.missingTranslations}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "وسائط R2 العامة" : "Public Media Assets"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.mediaCount}</p>
          </CardContent>
        </Card>
      </Grid>

      {/* Structured Page & SEO Editor */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>
            {isAr ? "محرر الصفحات والترجمة وـ SEO" : "Structured Page, Localization & SEO Editor"}
          </CardTitle>
          {canEdit ? <CmsPageEditorDialog locale={locale} mode="create" /> : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {data.pages.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد صفحات محفوظة في CMS بعد." : "No CMS page drafts saved yet."}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {data.pages.map((p) => (
                <div
                  key={p.id}
                  className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                >
                  <div>
                    <span className="text-brand-primary font-semibold">{p.pageKey}</span>
                    <span className="text-muted-foreground ms-2 text-xs">
                      EN: {p.translationCompleteEn ? "✓" : "Missing"} · AR:{" "}
                      {p.translationCompleteAr ? "✓" : "Missing"}
                      {p.publishedVersion ? ` · v${p.publishedVersion}` : ""}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={p.status === "PUBLISHED" ? "success" : "neutral"}>
                      {p.status}
                    </Badge>
                    {canEdit ? (
                      <CmsPageEditorDialog locale={locale} defaultPageKey={p.pageKey} mode="edit" />
                    ) : null}
                    <Button asChild size="sm" variant="ghost">
                      <Link href={`/${locale}/admin/cms/preview/${p.pageKey}`}>
                        {isAr ? "معاينة" : "Preview"}
                      </Link>
                    </Button>
                    <CmsStatusTransitionForm
                      locale={locale}
                      pageKey={p.pageKey}
                      canPublish={canPublish}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Partners Management */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{isAr ? "إدارة الشركاء الموثّقين" : "Verified Partners Management"}</CardTitle>
          {canEdit ? <CreatePartnerDialog locale={locale} /> : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {data.partners.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا يوجد شركاء مسجلون بعد." : "No partners added yet."}
            </p>
          ) : (
            data.partners.map((partner) => (
              <div
                key={partner.id}
                className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
              >
                <div>
                  <div className="text-brand-primary font-semibold">
                    {isAr ? partner.nameAr : partner.nameEn}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {partner.category ?? "Partner"} · {partner.status}
                  </div>
                </div>
                {canPublish ? (
                  <PartnerStatusButton locale={locale} partnerId={partner.id} />
                ) : (
                  <Badge variant="neutral">{partner.status}</Badge>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Media Library & Navigation */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>
              {isAr ? "مكتبة الوسائط العامة (Cloudflare R2)" : "Public Media Library (R2)"}
            </CardTitle>
            {canMedia ? (
              <UploadMediaDialog locale={locale} r2Configured={data.storageStatus.configured} />
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {!data.storageStatus.configured ? (
              <Alert variant="info">
                {isAr
                  ? "اضبط متغيرات R2_* لتفعيل رفع وسائط CMS العامة."
                  : "Configure R2_* environment variables to enable durable public media uploads."}
              </Alert>
            ) : (
              <p className="text-muted-foreground text-sm">
                {isAr
                  ? `عدد الوسائط العامة المخزّنة: ${data.stats.mediaCount}`
                  : `Public media assets stored: ${data.stats.mediaCount}`}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "التصفح والتذييل" : "Navigation & Footer Copy"}</CardTitle>
          </CardHeader>
          <CardContent>{canNav ? <NavigationConfigForm locale={locale} /> : null}</CardContent>
        </Card>
      </div>

      {/* Revisions */}
      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "سجل المراجعات الأخيرة" : "Recent Content Revisions"}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {data.recentRevisions.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد مراجعات مسجلة بعد." : "No content revisions recorded yet."}
            </p>
          ) : (
            data.recentRevisions.map((rev) => (
              <div
                key={rev.id}
                className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-xs"
              >
                <div>
                  <span className="text-brand-primary font-semibold">
                    {rev.targetType} · Rev #{rev.revisionNumber}
                  </span>
                  <span className="text-muted-foreground ms-2">
                    {rev.publishStatus} · {formatDate(rev.createdAt, locale)}
                    {rev.note ? ` · ${rev.note}` : ""}
                  </span>
                </div>
                {canRestore && rev.targetType === "CmsPage" ? (
                  <RestoreRevisionButton locale={locale} revisionId={rev.id} />
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
