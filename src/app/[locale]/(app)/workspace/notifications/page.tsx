import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberTelegramWorkspaceData } from "@/modules/telegram-server";
import { MemberTelegramLinkControls } from "./_components/member-telegram-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إشعارات تيليجرام — روبو" : "Telegram & Notifications — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function MemberNotificationsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/workspace/notifications`);

  const data = await getMemberTelegramWorkspaceData(authCtx);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 p-6">
      <PageHeader
        title={isAr ? "ربط تيليجرام وتفضيلات الإشعارات" : "Telegram Linking & Notifications"}
        description={
          isAr
            ? "اربط حسابك في ROBO بحسابك على تيليجرام باستخدام رمز آمن لمرة واحدة."
            : "Securely link your ROBO account to Telegram via a single-use expiring verification code."
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/workspace`}>{isAr ? "مساحة العضو" : "Workspace"}</Link>
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>{isAr ? "حالة ربط تيليجرام" : "Telegram Account Link"}</CardTitle>
          <Badge variant={data.link ? "success" : "neutral"}>
            {data.link ? (isAr ? "مرتبط" : "Linked") : isAr ? "غير مرتبط" : "Not Linked"}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {data.link ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "معرف تيليجرام الرقمي:" : "Verified numeric Telegram User ID:"}{" "}
              <span className="font-mono font-semibold">{data.link.telegramUserId.toString()}</span>
            </p>
          ) : null}
          <MemberTelegramLinkControls
            locale={locale}
            isLinked={Boolean(data.link)}
            botUsername={data.botUsername}
          />
        </CardContent>
      </Card>
    </div>
  );
}
