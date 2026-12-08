import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isSupportedLocale } from "@/i18n";
import { getOwnAccountSettings } from "@/modules/account-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { SecuritySettingsClient } from "./_components/security-settings-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "الأمان والجلسات — روبو" : "Security & Sessions — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function SettingsSecurityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/settings/security`);

  const data = await getOwnAccountSettings(authCtx);

  return (
    <SecuritySettingsClient
      locale={locale}
      mustChangePassword={data.profile.mustChangePassword}
      passwordChangedAt={data.profile.passwordChangedAt}
      sessions={data.sessions}
    />
  );
}
