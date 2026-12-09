import { type ReactNode } from "react";
import { OnboardingGateModal } from "@/components/auth/onboarding-gate-modal";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberTelegramWorkspaceData } from "@/modules/telegram-server";

interface AuthenticatedAppLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Authenticated Application Layout — structurally isolates all authenticated workspaces
 * (Admin Control Center, Member Workspace, Board/Committee Workspaces, Account Security)
 * from the Public Website Header and Footer, and enforces mandatory onboarding
 * (Password Change + Telegram Link) on first login or after password reset.
 */
export default async function AuthenticatedAppLayout({
  children,
  params,
}: AuthenticatedAppLayoutProps) {
  const { locale } = await params;
  const authCtx = await getCurrentAuthContext();
  const needsOnboarding =
    Boolean(authCtx) && (Boolean(authCtx?.mustChangePassword) || !authCtx?.telegramLinked);

  let botUsername: string | null = null;
  if (authCtx && needsOnboarding && isSupportedLocale(locale)) {
    const tgData = await getMemberTelegramWorkspaceData(authCtx).catch(() => null);
    botUsername = tgData?.botUsername ?? null;
  }

  return (
    <main id="main-content" className="bg-surface-secondary min-h-dvh flex-1">
      {children}
      {authCtx && needsOnboarding && isSupportedLocale(locale) && (
        <OnboardingGateModal
          locale={locale}
          displayName={authCtx.displayName}
          mustChangePassword={Boolean(authCtx.mustChangePassword)}
          telegramLinked={Boolean(authCtx.telegramLinked)}
          botUsername={botUsername}
        />
      )}
    </main>
  );
}
