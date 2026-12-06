import { Calendar, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAdminEventsDashboardData } from "@/modules/events-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { CreateEventForm } from "./_components/events-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "الفعاليات والحضور — إدارة روبو" : "Events & Attendance — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminEventsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/events`);

  if (!hasPermission(authCtx, PERMISSIONS.EVENTS_VIEW_ALL)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض وحدة الفعاليات والحضور."
            : "You do not have permission to view Events & Attendance."}
        </Alert>
      </div>
    );
  }

  const data = await getAdminEventsDashboardData(authCtx);
  const canManage = hasPermission(authCtx, PERMISSIONS.EVENTS_MANAGE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "الفعاليات والحضور" : "Events & Attendance"}
        description={
          isAr
            ? "إدارة الفعاليات، النشر العام، التسجيل، وتسجيل الحضور اليدوي ومن خلال المنظم مع سجل تصحيحات قابل للتدقيق."
            : "Manage events, public publishing, registrations, and Manual / Organizer Check-In attendance with auditable correction logs."
        }
      />

      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "إجمالي الفعاليات" : "Total Events"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">{data.stats.totalEvents}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "الفعاليات المنشورة" : "Published"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.publishedEvents}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "التسجيلات" : "Registrations"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-secondary">{data.stats.totalRegistrations}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "سجلات الحضور" : "Attendance Records"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.totalAttendanceRecords}</p>
          </CardContent>
        </Card>
      </Grid>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "إنشاء فعالية جديدة" : "Create New Event"}</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateEventForm locale={locale} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "قائمة الفعاليات" : "Events List"}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.events.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-6 w-6" />}
              title={isAr ? "لا توجد فعاليات بعد" : "No events yet"}
              description={
                isAr
                  ? "أنشئ أول فعالية وانشرها لعرضها في صفحة الفعاليات العامة."
                  : "Create your first event and publish it to appear on the public Events page."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "الفعالية" : "Event"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "التاريخ" : "Starts At"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحضور" : "Attendance"}</th>
                    <th className="py-2 text-start">{isAr ? "إدارة" : "Manage"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.events.map((ev) => (
                    <tr key={ev.id} className="border-border border-b last:border-0">
                      <td className="py-3 pe-4">
                        <div className="text-brand-primary font-semibold">
                          {isAr ? ev.titleAr : ev.titleEn}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          /{ev.slug} · {ev.format}
                        </div>
                      </td>
                      <td className="text-muted-foreground py-3 pe-4 text-xs">
                        {formatDate(ev.startsAt, locale)}
                      </td>
                      <td className="py-3 pe-4">
                        <Badge variant={ev.status === "PUBLISHED" ? "success" : "neutral"}>
                          {ev.status}
                        </Badge>
                        {ev.isPublic ? (
                          <Badge variant="accent" className="ms-1">
                            {isAr ? "عام" : "Public"}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="py-3 pe-4 text-xs">
                        {ev._count.attendances} / {ev._count.registrations}
                      </td>
                      <td className="py-3">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/${locale}/admin/events/${ev.id}`}>
                            {isAr ? "إدارة الحضور" : "Attendance & Details"}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
