import { ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { PageHeader, SectionHeader } from "@/components/shared";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getLeadershipOverview } from "@/modules/members-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { AssignLeadershipDialog, EndLeadershipButton } from "./_components/leadership-forms";

export const dynamic = "force-dynamic";

interface AdminLeadershipPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminLeadershipPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة القيادة — إدارة روبو" : "Leadership Management — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminLeadershipPage({ params }: AdminLeadershipPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/leadership`);

  if (!hasPermission(authCtx, PERMISSIONS.LEADERSHIP_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض الهيكل القيادي."
            : "You do not have permission to view leadership assignments."}
        </Alert>
      </div>
    );
  }

  const data = await getLeadershipOverview(authCtx);
  const canManage =
    hasPermission(authCtx, PERMISSIONS.LEADERSHIP_ASSIGN_BOARD) ||
    hasPermission(authCtx, PERMISSIONS.LEADERSHIP_ASSIGN_COMMITTEE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8">
      <PageHeader
        title={isAr ? "إدارة القيادة التنظيمية" : "Organizational Leadership Management"}
        description={
          isAr
            ? "مجلس الإدارة (الرئيس والنائب) وقيادات اللجان السبع (رئيس ونائب لكل لجنة) مع حفظ السجل التاريخي."
            : "Board Head, Board Vice Head, and Committee Heads & Vice Heads across ROBO's seven committees with full historical preservation."
        }
        actions={
          canManage ? (
            <AssignLeadershipDialog
              locale={locale}
              committees={data.committees}
              activeMembers={data.activeMembers}
            />
          ) : null
        }
      />

      {/* Board Leadership */}
      <section className="flex flex-col gap-4">
        <SectionHeader title={isAr ? "مجلس الإدارة" : "Board Leadership"} />
        <Grid cols={2} gap="medium">
          {(["BOARD_HEAD", "BOARD_VICE_HEAD"] as const).map((pos) => {
            const current = data.board.find((b) => b.position === pos);
            return (
              <Card key={pos}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {pos === "BOARD_HEAD"
                        ? isAr
                          ? "رئيس مجلس الإدارة"
                          : "Board Head"
                        : isAr
                          ? "نائب رئيس مجلس الإدارة"
                          : "Board Vice Head"}
                    </CardTitle>
                    <Badge variant="accent">{pos}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-3 text-sm">
                  {current ? (
                    <>
                      <Link
                        href={`/${locale}/admin/members/${current.member.id}`}
                        className="text-brand-primary hover:text-accent-text font-semibold hover:underline"
                      >
                        {isAr ? current.member.fullNameAr : current.member.fullNameEn} (
                        {current.member.memberCode})
                      </Link>
                      {canManage ? (
                        <EndLeadershipButton locale={locale} assignmentId={current.id} />
                      ) : null}
                    </>
                  ) : (
                    <span className="text-muted-foreground">{isAr ? "شاغر" : "Vacant"}</span>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </Grid>
      </section>

      {/* Committee Leadership */}
      <section className="flex flex-col gap-4">
        <SectionHeader
          title={isAr ? "قيادات اللجان السبع" : "Committee Leadership (7 Committees)"}
        />
        <Grid cols={2} gap="medium">
          {data.committees.map((c) => {
            const head = data.committeeLeadership.find(
              (l) => l.committeeId === c.id && l.position === "COMMITTEE_HEAD",
            );
            const viceHead = data.committeeLeadership.find(
              (l) => l.committeeId === c.id && l.position === "COMMITTEE_VICE_HEAD",
            );

            return (
              <Card key={c.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{isAr ? c.nameAr : c.nameEn}</CardTitle>
                    <Badge variant="primary">{c.code}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-muted-foreground text-xs">
                        {isAr ? "رئيس اللجنة: " : "Head: "}
                      </span>
                      {head ? (
                        <Link
                          href={`/${locale}/admin/members/${head.member.id}`}
                          className="text-brand-primary font-semibold hover:underline"
                        >
                          {isAr ? head.member.fullNameAr : head.member.fullNameEn}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </div>
                    {head && canManage ? (
                      <EndLeadershipButton locale={locale} assignmentId={head.id} />
                    ) : null}
                  </div>

                  <div className="border-border flex items-center justify-between gap-2 border-t pt-2.5">
                    <div>
                      <span className="text-muted-foreground text-xs">
                        {isAr ? "نائب الرئيس: " : "Vice Head: "}
                      </span>
                      {viceHead ? (
                        <Link
                          href={`/${locale}/admin/members/${viceHead.member.id}`}
                          className="text-brand-primary font-semibold hover:underline"
                        >
                          {isAr ? viceHead.member.fullNameAr : viceHead.member.fullNameEn}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </div>
                    {viceHead && canManage ? (
                      <EndLeadershipButton locale={locale} assignmentId={viceHead.id} />
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </Grid>
      </section>

      {/* Leadership History */}
      {data.history.length > 0 ? (
        <section className="flex flex-col gap-4">
          <SectionHeader title={isAr ? "سجل القيادة السابق" : "Leadership Assignment History"} />
          <Card>
            <CardContent className="divide-border flex flex-col divide-y p-4 text-sm">
              {data.history.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <span className="text-brand-primary font-semibold">
                      {isAr ? h.member.fullNameAr : h.member.fullNameEn}
                    </span>{" "}
                    <Badge variant="neutral">{h.position}</Badge>
                    {h.committee ? (
                      <span className="text-muted-foreground ms-1.5 text-xs">
                        ({h.committee.code})
                      </span>
                    ) : null}
                  </div>
                  <span className="type-caption text-muted-foreground">
                    {formatDate(h.startedAt.toISOString(), locale)} →{" "}
                    {h.endedAt ? formatDate(h.endedAt.toISOString(), locale) : "—"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      ) : null}
    </div>
  );
}
