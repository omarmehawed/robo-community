"use client";

import { useActionState } from "react";
import { Alert, Button } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  generateLinkCodeAction,
  type TelegramActionState,
  unlinkTelegramAction,
} from "@/modules/telegram";

const INITIAL: TelegramActionState = { status: "idle" };

export function MemberTelegramLinkControls({
  locale,
  isLinked,
  botUsername,
}: {
  locale: Locale;
  isLinked: boolean;
  botUsername: string | null;
}) {
  const isAr = locale === "ar";
  const [genState, genAction, generating] = useActionState(generateLinkCodeAction, INITIAL);
  const [, unlinkAction, unlinking] = useActionState(unlinkTelegramAction, INITIAL);

  if (isLinked) {
    return (
      <form action={unlinkAction}>
        <input type="hidden" name="locale" value={locale} />
        <Button type="submit" size="sm" variant="outline" disabled={unlinking}>
          {isAr ? "فصل حساب تيليجرام" : "Unlink Telegram Account"}
        </Button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form action={genAction}>
        <input type="hidden" name="locale" value={locale} />
        <Button type="submit" size="sm" variant="primary" disabled={generating}>
          {isAr ? "توليد رمز ربط لمرة واحدة (15 دقيقة)" : "Generate One-Time Link Code (15 min)"}
        </Button>
      </form>
      {genState.status === "error" && genState.message ? (
        <Alert variant="danger">{genState.message}</Alert>
      ) : null}
      {genState.status === "success" && genState.linkCode ? (
        <Alert variant="success">
          {isAr
            ? `أرسل الأمر التالي إلى البوت ${botUsername ? `@${botUsername}` : "الرسمي"}: /link ${genState.linkCode}`
            : `Send this command to ${botUsername ? `@${botUsername}` : "the official ROBO bot"}: /link ${genState.linkCode}`}
        </Alert>
      ) : null}
    </div>
  );
}
