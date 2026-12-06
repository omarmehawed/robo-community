import { ArrowRight, ShieldAlert, UsersRound } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { listCommitteesWithStats } from "@/modules/members-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface AdminCommitteesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminCommitteesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة اللجان — إدارة روبو" : "Committees Management — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminCommitteesPage({ params }: AdminCommitteesPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/committees`);

  if (!hasPermission(authCtx, PERMISSIONS.COMMITTEES_RECORD_VIEW_ALL)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "لا تملك صلاحية عرض اللجان." : "You do not have permission to view committees."}
        </Alert>
      </div>
    );
  }

  const committees = await listCommitteesWithStats(authCtx);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "لجان روبو السبع الرسمية" : "ROBO Seven Official Committees"}
        description={
          isAr
            ? "متابعة اللجان السبع وعدد الأعضاء النشطين ورؤساء ونواب اللجان."
            : "Manage ROBO's seven official committees, active member counts, and current Head / Vice Head assignments."
        }
      />

      <Grid cols={3} gap="medium">
        {committees.map((c) => (
          <Card key={c.id} className="flex h-full flex-col overflow-hidden">
            <div
              aria-hidden="true"
              className={
                c.category === "technical"
                  ? "bg-brand-accent h-1 w-full"
                  : "bg-brand-primary h-1 w-full"
              }
            />
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant={c.category === "technical" ? "accent" : "primary"}>{c.code}</Badge>
                <span className="type-mono text-brand-primary inline-flex items-center gap-1 text-xs font-semibold">
                  <UsersRound className="h-3.5 w-3.5" aria-hidden="true" />
                  {c.activeMemberCount} {isAr ? "عضو نشط" : "active"}
                </span>
              </div>
              <CardTitle className="mt-2">{isAr ? c.nameAr : c.nameEn}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-2 text-sm">
              <p className="type-body-sm text-muted-foreground">
                {isAr ? c.descriptionAr : c.descriptionEn}
              </p>
              <div className="border-border mt-2 space-y-1 border-t pt-3 text-xs">
                <p>
                  <span className="text-muted-foreground">{isAr ? "رئيس اللجنة: " : "Head: "}</span>
                  <strong className="text-brand-primary">
                    {c.head ? (isAr ? c.head.fullNameAr : c.head.fullNameEn) : "—"}
                  </strong>
                </p>
                <p>
                  <span className="text-muted-foreground">
                    {isAr ? "نائب الرئيس: " : "Vice Head: "}
                  </span>
                  <strong className="text-brand-primary">
                    {c.viceHead ? (isAr ? c.viceHead.fullNameAr : c.viceHead.fullNameEn) : "—"}
                  </strong>
                </p>
              </div>
            </CardContent>
            <CardFooter className="border-border/60 border-t pt-4">
              <Button
                asChild
                variant="outline"
                size="sm"
                trailingIcon={<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/admin/committees/${c.slug}`}>
                  {isAr ? "عرض تفاصيل اللجنة" : "View Committee Details"}
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </Grid>
    </div>
  );
}
