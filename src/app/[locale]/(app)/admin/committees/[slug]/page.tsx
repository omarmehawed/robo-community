import { ArrowLeft } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getCommitteeDetailBySlug } from "@/modules/members-server";

export const dynamic = "force-dynamic";

interface AdminCommitteeDetailProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: AdminCommitteeDetailProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "تفاصيل اللجنة — إدارة روبو" : "Committee Details — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminCommitteeDetailPage({ params }: AdminCommitteeDetailProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/committees/${slug}`);

  let detail;
  try {
    detail = await getCommitteeDetailBySlug(authCtx, slug);
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <Button
          asChild
          variant="outline"
          size="sm"
          leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
        >
          <Link href={`/${locale}/admin/committees`}>
            {isAr ? "العودة إلى اللجان" : "Back to Committees"}
          </Link>
        </Button>
      </div>

      <PageHeader
        overline={detail.committee.code}
        title={isAr ? detail.committee.nameAr : detail.committee.nameEn}
        description={isAr ? detail.committee.descriptionAr : detail.committee.descriptionEn}
      />

      {/* Head & Vice Head */}
      <Grid cols={2} gap="medium">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{isAr ? "رئيس اللجنة" : "Committee Head"}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {detail.activeHead ? (
              <Link
                href={`/${locale}/admin/members/${detail.activeHead.member.id}`}
                className="text-accent-text font-semibold hover:underline"
              >
                {isAr ? detail.activeHead.member.fullNameAr : detail.activeHead.member.fullNameEn} (
                {detail.activeHead.member.memberCode})
              </Link>
            ) : (
              <span className="text-muted-foreground">{isAr ? "غير معيّن" : "Unassigned"}</span>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "نائب رئيس اللجنة" : "Committee Vice Head"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {detail.activeViceHead ? (
              <Link
                href={`/${locale}/admin/members/${detail.activeViceHead.member.id}`}
                className="text-accent-text font-semibold hover:underline"
              >
                {isAr
                  ? detail.activeViceHead.member.fullNameAr
                  : detail.activeViceHead.member.fullNameEn}{" "}
                ({detail.activeViceHead.member.memberCode})
              </Link>
            ) : (
              <span className="text-muted-foreground">{isAr ? "غير معيّن" : "Unassigned"}</span>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Active Members Roster */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "الأعضاء النشطون" : "Active Committee Members"} ({detail.activeMembers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {detail.activeMembers.length === 0 ? (
            <p className="type-body-sm text-muted-foreground">
              {isAr
                ? "لا يوجد أعضاء نشطون في هذه اللجنة حالياً."
                : "No active members assigned yet."}
            </p>
          ) : (
            <div className="divide-border flex flex-col divide-y text-sm">
              {detail.activeMembers.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <Link
                      href={`/${locale}/admin/members/${m.member.id}`}
                      className="text-brand-primary hover:text-accent-text font-semibold hover:underline"
                    >
                      {isAr ? m.member.fullNameAr : m.member.fullNameEn}
                    </Link>
                    <p className="type-mono text-muted-foreground text-xs">{m.member.memberCode}</p>
                  </div>
                  <Badge variant="success">{formatDate(m.startedAt.toISOString(), locale)}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preserved Historical Memberships */}
      {detail.historicalMembers.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {isAr ? "سجل الأعضاء السابقين" : "Historical Committee Memberships"}
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-border flex flex-col divide-y text-sm">
            {detail.historicalMembers.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 py-2">
                <span className="text-brand-secondary">
                  {isAr ? h.member.fullNameAr : h.member.fullNameEn} ({h.member.memberCode})
                </span>
                <span className="type-caption text-muted-foreground">
                  {formatDate(h.startedAt.toISOString(), locale)} →{" "}
                  {h.endedAt ? formatDate(h.endedAt.toISOString(), locale) : "—"}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
