import { Send } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { getOwnAccountSettings } from "@/modules/account-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberTelegramWorkspaceData } from "@/modules/telegram-server";
import { MemberTelegramLinkControls } from "../workspace/notifications/_components/member-telegram-forms";
import { GeneralSettingsClient } from "./_components/general-settings-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إعدادات الحساب — روبو" : "Account Settings — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/settings`);

  const [data, telegramData] = await Promise.all([
    getOwnAccountSettings(authCtx),
    getMemberTelegramWorkspaceData(authCtx),
  ]);

  return (
    <div className="flex flex-col gap-6">
      {/* Connect Telegram Account directly from Account Settings */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="text-brand-accent h-4 w-4" aria-hidden="true" />
              {isAr ? "ربط حساب تيليجرام" : "Connect Telegram Account"}
            </CardTitle>
            <CardDescription>
              {isAr
                ? "اربط حسابك الشخصي ببوت ROBO على تيليجرام لتلقي التنبيهات والرسائل الرسمية مباشرة."
                : "Link your personal account to the official ROBO Telegram bot to receive direct notifications."}
            </CardDescription>
          </div>
          <Badge variant={telegramData.link ? "success" : "neutral"}>
            {telegramData.link
              ? isAr
                ? "مرتبط"
                : "Connected"
              : isAr
                ? "غير مرتبط"
                : "Not Connected"}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {telegramData.link ? (
            <p className="text-text-secondary flex flex-wrap items-center gap-2 text-sm">
              <span>{isAr ? "مرتبط بحساب تيليجرام:" : "Connected to username:"}</span>
              <Badge variant="success" className="font-mono text-xs font-semibold">
                {telegramData.link.telegramUsernameSnapshot
                  ? `@${telegramData.link.telegramUsernameSnapshot}`
                  : isAr
                    ? "حساب تيليجرام موثّق"
                    : "Verified Telegram Account"}
              </Badge>
            </p>
          ) : null}
          <MemberTelegramLinkControls
            locale={locale}
            isLinked={Boolean(telegramData.link)}
            botUsername={telegramData.botUsername}
          />
        </CardContent>
      </Card>

      <GeneralSettingsClient
        locale={locale}
        preferences={data.preferences}
        isSuperAdmin={data.profile.systemRole === "SUPER_ADMIN"}
      />
    </div>
  );
}
