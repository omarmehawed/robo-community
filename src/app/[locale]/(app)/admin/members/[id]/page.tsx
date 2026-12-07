import { ArrowLeft, Lock } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberProfileById, listCommitteesWithStats } from "@/modules/members-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import {
  TransferCommitteeDialog,
  UpdateMemberStatusDialog,
} from "./_components/member-actions-forms";

export const dynamic = "force-dynamic";

interface MemberProfilePageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: MemberProfilePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "ملف العضو الخاص — إدارة روبو" : "Private Member Profile — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminMemberProfilePage({ params }: MemberProfilePageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/members/${id}`);

  let profile;
  try {
    profile = await getMemberProfileById(authCtx, id);
  } catch {
    notFound();
  }

  const canUpdate =
    hasPermission(authCtx, PERMISSIONS.MEMBERS_UPDATE) ||
    hasPermission(authCtx, PERMISSIONS.MEMBERS_COMMITTEE_TRANSFER) ||
    hasPermission(authCtx, PERMISSIONS.MEMBERS_STATUS_UPDATE);
  const committees = canUpdate ? await listCommitteesWithStats(authCtx) : [];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <Button
          asChild
          variant="outline"
          size="sm"
          leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
        >
          <Link href={`/${locale}/admin/members`}>
            {isAr ? "العودة إلى الأعضاء" : "Back to Members"}
          </Link>
        </Button>
        <Badge variant="accent">
          <Lock className="me-1 h-3 w-3" aria-hidden="true" />
          {isAr ? "ملف عضو خاص" : "Private Member Profile"}
        </Badge>
      </div>

      <PageHeader
        overline={profile.memberCode}
        title={isAr ? profile.fullNameAr : profile.fullNameEn}
        description={isAr ? profile.fullNameEn : profile.fullNameAr}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                profile.status === "ACTIVE"
                  ? "success"
                  : profile.status === "ALUMNI"
                    ? "primary"
                    : "neutral"
              }
            >
              {profile.status}
            </Badge>
            {canUpdate ? (
              <>
                <TransferCommitteeDialog
                  locale={locale}
                  memberId={profile.id}
                  currentCommitteeId={profile.activeCommittee?.id ?? null}
                  committees={committees}
                />
                <UpdateMemberStatusDialog
                  locale={locale}
                  memberId={profile.id}
                  currentStatus={profile.status}
                />
              </>
            ) : null}
          </div>
        }
      />

      {/* A. Personal & B. Organizational Information */}
      <Grid cols={2} gap="medium">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "المعلومات الشخصية (خاصة)" : "Personal Information (Private)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>
              <span className="text-muted-foreground">
                {isAr ? "الاسم (إنجليزي): " : "Name (EN): "}
              </span>
              <strong className="text-brand-primary">{profile.fullNameEn}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">
                {isAr ? "الاسم (عربي): " : "Name (AR): "}
              </span>
              <strong className="text-brand-primary">{profile.fullNameAr}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">
                {isAr ? "الحساب المرتبط: " : "Linked Account: "}
              </span>
              <span className="type-mono text-xs">
                {profile.user ? `@${profile.user.username}` : "—"}
              </span>
            </p>
            <p>
              <span className="text-muted-foreground">{isAr ? "الهاتف: " : "Phone: "}</span>
              <span>{profile.phone ?? "—"}</span>
            </p>
            <p>
              <span className="text-muted-foreground">
                {isAr ? "الرقم الجامعي: " : "University ID: "}
              </span>
              <span>{profile.universityId ?? "—"}</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "المعلومات التنظيمية" : "Organizational Information"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <p>
              <span className="text-muted-foreground">
                {isAr ? "رقم العضوية: " : "Member ID: "}
              </span>
              <strong className="type-mono text-brand-primary">{profile.memberCode}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">
                {isAr ? "اللجنة النشطة: " : "Active Committee: "}
              </span>
              {profile.activeCommittee ? (
                <Badge variant="accent">
                  {profile.activeCommittee.code} —{" "}
                  {isAr ? profile.activeCommittee.nameAr : profile.activeCommittee.nameEn}
                </Badge>
              ) : (
                <span>—</span>
              )}
            </p>
            <p>
              <span className="text-muted-foreground">
                {isAr ? "تاريخ الانضمام: " : "Join Date: "}
              </span>
              <span>{formatDate(profile.joinedAt.toISOString(), locale)}</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-muted-foreground">
                {isAr ? "القيادة الحالية: " : "Active Leadership: "}
              </span>
              {profile.activeLeadership.length === 0 ? (
                <span>{isAr ? "عضو" : "Member"}</span>
              ) : (
                profile.activeLeadership.map((l) => (
                  <Badge key={l.id} variant="primary">
                    {l.position}
                  </Badge>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </Grid>

      {/* C. Preserved Membership & Committee History */}
      <Grid cols={2} gap="medium">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "سجل اللجان (محفوظ بالكامل)" : "Committee Assignment History"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {profile.committeeMemberships.length === 0 ? (
              <p className="text-muted-foreground">—</p>
            ) : (
              profile.committeeMemberships.map((cm) => (
                <div
                  key={cm.id}
                  className="border-border flex items-center justify-between gap-2 border-b pb-2 last:border-b-0"
                >
                  <div>
                    <p className="text-brand-primary font-semibold">
                      {cm.committee.code} — {isAr ? cm.committee.nameAr : cm.committee.nameEn}
                    </p>
                    <p className="type-caption text-muted-foreground">
                      {formatDate(cm.startedAt.toISOString(), locale)} →{" "}
                      {cm.endedAt
                        ? formatDate(cm.endedAt.toISOString(), locale)
                        : isAr
                          ? "حالي"
                          : "Active"}
                    </p>
                  </div>
                  <Badge variant={cm.endedAt ? "neutral" : "success"}>
                    {cm.endedAt ? (isAr ? "سابق" : "Ended") : isAr ? "نشط" : "Active"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "سجل حالات العضوية والقيادة" : "Status & Leadership History"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            {profile.statusHistory.map((sh) => (
              <div
                key={sh.id}
                className="border-border flex items-center justify-between gap-2 border-b pb-2 last:border-b-0"
              >
                <span className="text-brand-primary text-xs font-medium">
                  {sh.previousStatus ? `${sh.previousStatus} → ` : ""}
                  {sh.newStatus}
                </span>
                <span className="type-caption text-muted-foreground">
                  {formatDate(sh.createdAt.toISOString(), locale)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </Grid>

      {/* D. Future Profile Sections (Planned — Zero Fake Data) */}
      <Alert variant="info">
        {isAr
          ? "الأقسام المستقبلية في ملف العضو (النقاط والرتب، الإنجازات، المهام، الفعاليات، المسابقات) ستتفعّل في المراحل 8–11 دون عرض بيانات وهمية."
          : "Future member profile sections (Points, Ranks, Achievements, Tasks, Events, Competitions) will populate automatically in Phases 8–11 without fabricated data."}
      </Alert>
    </div>
  );
}
