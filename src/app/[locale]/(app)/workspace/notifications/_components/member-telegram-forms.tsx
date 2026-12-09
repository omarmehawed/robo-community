"use client";

import { Check, Copy, ExternalLink, RefreshCw, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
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
  const router = useRouter();
  const [genState, genAction, generating] = useActionState(generateLinkCodeAction, INITIAL);
  const [, unlinkAction, unlinking] = useActionState(unlinkTelegramAction, INITIAL);
  const openedCodeRef = useRef<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState<string | null>(null);

  const cleanBotUsername = botUsername?.replace(/^@/, "").trim() || null;
  const linkCode = genState.status === "success" ? (genState.linkCode ?? null) : null;
  const deepLinkUrl =
    linkCode && cleanBotUsername
      ? `https://t.me/${encodeURIComponent(cleanBotUsername)}?start=${encodeURIComponent(linkCode)}`
      : null;

  const checkStatus = useCallback(
    async (manual: boolean) => {
      if (manual) {
        setChecking(true);
        setVerifyFeedback(null);
      }
      try {
        const res = await fetch("/api/account/telegram-link-status", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { linked?: boolean };
        if (data.linked) {
          router.refresh();
        } else if (manual) {
          setVerifyFeedback(
            isAr
              ? "لم يصل تأكيد الربط من تيليجرام بعد. تأكد من فتح البوت والضغط على Start أو إرسال رمز الربط داخل المحادثة، ثم أعد التحقق."
              : "Link confirmation not received yet. Open the bot and press Start (or send the /start code below inside the chat), then click Verify again.",
          );
        }
      } finally {
        if (manual) setChecking(false);
      }
    },
    [isAr, router],
  );

  useEffect(() => {
    if (deepLinkUrl && linkCode && openedCodeRef.current !== linkCode) {
      openedCodeRef.current = linkCode;
      window.open(deepLinkUrl, "_blank", "noopener,noreferrer");
    }
  }, [deepLinkUrl, linkCode]);

  useEffect(() => {
    if (isLinked || !linkCode) return;
    const timer = window.setInterval(() => {
      void checkStatus(false);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isLinked, linkCode, checkStatus]);

  async function copyCommand() {
    if (!linkCode) return;
    try {
      await navigator.clipboard.writeText(`/start ${linkCode}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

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
            ? "لم يتم ضبط TELEGRAM_BOT_TOKEN / TELEGRAM_BOT_USERNAME في متغيرات البيئة على الخادم بعد."
            : "TELEGRAM_BOT_TOKEN / TELEGRAM_BOT_USERNAME is not configured in server environment variables yet."}
        </Alert>
      ) : null}

      {genState.status === "error" && genState.message ? (
        <Alert variant="danger">{genState.message}</Alert>
      ) : null}

      {deepLinkUrl && linkCode ? (
        <div className="border-success/30 bg-success/5 flex flex-col gap-3 rounded-lg border p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-text-primary text-xs">
              {isAr
                ? "1) افتح البوت واضغط Start. 2) سيتم تأكيد الربط تلقائياً خلال ثوانٍ."
                : "1) Open the bot and press Start. 2) Connection confirms automatically within seconds."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm" variant="primary">
                <a href={deepLinkUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "فتح بوت تيليجرام" : "Open Telegram Bot"}
                </a>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={checking}
                onClick={() => void checkStatus(true)}
              >
                <RefreshCw
                  className={`me-1.5 h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {isAr ? "تحقق من الربط الآن" : "Verify Connection"}
              </Button>
            </div>
          </div>

          <div className="border-border-subtle bg-surface flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs">
            <span className="text-text-muted">
              {isAr
                ? "إذا كانت المحادثة مفتوحة مسبقاً ولم يتم الربط تلقائياً، أرسل:"
                : "If chat was already open in Telegram, paste & send:"}{" "}
              <code className="text-brand-primary font-mono font-semibold">{`/start ${linkCode}`}</code>
            </span>
            <Button type="button" size="sm" variant="ghost" onClick={() => void copyCommand()}>
              {copied ? (
                <>
                  <Check className="text-success me-1 h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "تم النسخ" : "Copied"}
                </>
              ) : (
                <>
                  <Copy className="me-1 h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "نسخ" : "Copy"}
                </>
              )}
            </Button>
          </div>
        </div>
      ) : null}

      {verifyFeedback ? <Alert variant="info">{verifyFeedback}</Alert> : null}
    </div>
  );
}
