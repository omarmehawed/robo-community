import { Megaphone, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { getAdminAnnouncementsData } from "@/modules/telegram-server";
import { CreateAnnouncementForm, PublishAnnouncementForm } from "./_components/announcements-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة الإعلانات — إدارة روبو" : "Announcements — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminAnnouncementsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/announcements`);

  if (!hasPermission(authCtx, PERMISSIONS.ANNOUNCEMENTS_CREATE)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "لا تملك صلاحية إدارة الإعلانات." : "Not authorized to manage announcements."}
        </Alert>
      </div>
    );
  }

  const data = await getAdminAnnouncementsData(authCtx);
  const canPublish = hasPermission(authCtx, PERMISSIONS.ANNOUNCEMENTS_PUBLISH);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة الإعلانات" : "Announcements Management"}
        description={
          isAr
            ? "إنشاء ومراجعة ونشر الإعلانات الداخلية والعامة مع إرسال لمرة واحدة إلى قنوات تيليجرام المعتمدة."
            : "Draft, publish, and broadcast announcements once to verified Telegram destinations and the public homepage."
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "إنشاء إعلان جديد" : "Create New Announcement"}</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateAnnouncementForm locale={locale} destinations={data.destinations} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "قائمة الإعلانات" : "Announcements"}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.announcements.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-6 w-6" />}
              title={isAr ? "لا توجد إعلانات بعد" : "No announcements yet"}
              description={
                isAr
                  ? "أنشئ أول إعلان وانشره للأعضاء أو الجمهور."
                  : "Create your first announcement above."
              }
            />
          ) : (
            <div className="flex flex-col gap-3">
              {data.announcements.map((a) => (
                <div
                  key={a.id}
                  className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                >
                  <div>
                    <div className="text-brand-primary font-semibold">
                      {isAr ? a.titleAr : a.titleEn}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {a.audience} · {a.isPublic ? "Public" : "Internal"} ·{" "}
                      {formatDate(a.createdAt, locale)}
                      {a.telegramDispatchedAt ? " · Dispatched to Telegram" : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={a.status === "PUBLISHED" ? "success" : "neutral"}>
                      {a.status}
                    </Badge>
                    {canPublish ? (
                      <PublishAnnouncementForm
                        locale={locale}
                        announcementId={a.id}
                        alreadyDispatched={Boolean(a.telegramDispatchedAt)}
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
