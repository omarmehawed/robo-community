import { notFound, redirect } from "next/navigation";
import { isSupportedLocale } from "@/i18n";

export const dynamic = "force-dynamic";

export default async function LegacyAccountSecurityRedirectPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  redirect(`/${locale}/settings/security`);
}
