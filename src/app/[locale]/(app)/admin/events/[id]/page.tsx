import { ArrowLeft, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAdminEventDetail } from "@/modules/events-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import {
  ManualAttendanceForm,
  RegisterMemberForm,
  UpdateEventStatusForm,
} from "../_components/events-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title:
      locale === "ar" ? "تفاصيل الفعالية والحضور — إدارة روبو" : "Event Attendance — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminEventDetailPage({ params }: PageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/events/${id}`);

  if (!hasPermission(authCtx, PERMISSIONS.EVENTS_VIEW_ALL)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "غير مصرح لك بعرض هذه الفعالية." : "Not authorized to view this event."}
        </Alert>
      </div>
    );
  }

  const detail = await getAdminEventDetail(authCtx, id).catch(() => null);
  if (!detail) notFound();

  const canManage = hasPermission(authCtx, PERMISSIONS.EVENTS_MANAGE);
  const canRecord = hasPermission(authCtx, PERMISSIONS.ATTENDANCE_RECORD);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${locale}/admin/events`}>
            <ArrowLeft className="me-1 h-4 w-4 rtl:rotate-180" />
            {isAr ? "العودة إلى الفعاليات" : "Back to Events"}
          </Link>
        </Button>
      </div>

      <PageHeader
        title={isAr ? detail.event.titleAr : detail.event.titleEn}
        description={`${formatDate(detail.event.startsAt, locale)} · ${isAr ? detail.event.locationAr : detail.event.locationEn}`}
        actions={<Badge variant="accent">{detail.event.status}</Badge>}
      />

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "حالة النشر" : "Publishing & Visibility"}</CardTitle>
          </CardHeader>
          <CardContent>
            <UpdateEventStatusForm
              locale={locale}
              eventId={detail.event.id}
              currentStatus={detail.event.status}
              isPublic={detail.event.isPublic}
            />
          </CardContent>
        </Card>
      ) : null}

      {canRecord ? (
        <Card variant="highlighted">
          <CardHeader>
            <CardTitle>
              {isAr
                ? "تسجيل الحضور اليدوي / المنظم (QR مؤجّل)"
                : "Manual Attendance & Organizer Check-In"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ManualAttendanceForm
              locale={locale}
              eventId={detail.event.id}
              members={detail.members}
            />
            <div className="border-border border-t pt-4">
              <RegisterMemberForm
                locale={locale}
                eventId={detail.event.id}
                members={detail.members}
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>
            {isAr ? "سجلات الحضور والتصحيحات" : "Attendance Records & Correction Logs"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {detail.attendances.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد سجلات حضور بعد." : "No attendance records recorded yet."}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {detail.attendances.map((a) => (
                <div key={a.id} className="border-border rounded-lg border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-brand-primary font-semibold">
                        {a.member ? (isAr ? a.member.fullNameAr : a.member.fullNameEn) : a.memberId}
                      </span>
                      <span className="text-muted-foreground ms-2 text-xs">
                        {a.method} · {formatDate(a.checkedInAt, locale)}
                      </span>
                    </div>
                    <Badge variant={a.status === "PRESENT" ? "success" : "neutral"}>
                      {a.status}
                    </Badge>
                  </div>
                  {a.corrections.length > 0 ? (
                    <div className="bg-surface-secondary mt-2 rounded p-2 text-xs">
                      {a.corrections.map((c) => (
                        <div key={c.id}>
                          {c.previousStatus} → {c.newStatus}: {c.reason} (
                          {formatDate(c.createdAt, locale)})
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
