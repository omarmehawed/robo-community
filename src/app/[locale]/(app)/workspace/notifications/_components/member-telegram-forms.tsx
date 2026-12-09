"use client";

import { ExternalLink, Send } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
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
  const openedCodeRef = useRef<string | null>(null);

  const cleanBotUsername = botUsername?.replace(/^@/, "").trim() || null;
  const deepLinkUrl =
    genState.status === "success" && genState.linkCode && cleanBotUsername
      ? `https://t.me/${encodeURIComponent(cleanBotUsername)}?start=${encodeURIComponent(genState.linkCode)}`
      : null;

  useEffect(() => {
    if (deepLinkUrl && genState.linkCode && openedCodeRef.current !== genState.linkCode) {
      openedCodeRef.current = genState.linkCode;
      window.open(deepLinkUrl, "_blank", "noopener,noreferrer");
    }
  }, [deepLinkUrl, genState.linkCode]);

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
        <Button
          type="submit"
          size="sm"
          variant="primary"
          disabled={generating || !cleanBotUsername}
        >
          <Send className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {generating
            ? isAr
              ? "جارٍ فتح تيليجرام..."
              : "Opening Telegram..."
            : isAr
              ? "ربط حساب تيليجرام"
              : "Connect Telegram"}
        </Button>
      </form>

      {!cleanBotUsername ? (
        <Alert variant="warning">
          {isAr
            ? "لم يتم ضبط TELEGRAM_BOT_USERNAME في متغيرات البيئة على الخادم بعد."
            : "TELEGRAM_BOT_USERNAME is not configured in server environment variables yet."}
        </Alert>
      ) : null}

      {genState.status === "error" && genState.message ? (
        <Alert variant="danger">{genState.message}</Alert>
      ) : null}

      {deepLinkUrl ? (
        <div className="border-success/30 bg-success/5 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <p className="text-text-primary text-xs">
            {isAr
              ? "اضغط على الزر لفتح بوت ROBO على تيليجرام واضغط Start لإتمام الربط واستلام رسالة الترحيب."
              : "Click below to open the ROBO Telegram bot and press Start to complete linking and receive your welcome message."}
          </p>
          <Button asChild size="sm" variant="primary">
            <a href={deepLinkUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "فتح بوت تيليجرام" : "Open Telegram Bot"}
            </a>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
