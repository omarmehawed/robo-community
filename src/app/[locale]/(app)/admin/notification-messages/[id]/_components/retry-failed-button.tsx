"use client";

import { RefreshCw } from "lucide-react";
import { useActionState } from "react";
import { Alert, Button } from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  retryFailedBroadcastTelegramAction,
  type BroadcastActionState,
} from "@/modules/notifications";

const INITIAL_STATE: BroadcastActionState = { status: "idle" };

export function RetryFailedTelegramButton({
  locale,
  broadcastId,
  retryableFailedCount,
}: {
  locale: Locale;
  broadcastId: string;
  retryableFailedCount: number;
}) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(
    retryFailedBroadcastTelegramAction,
    INITIAL_STATE,
  );

  return (
    <div className="flex flex-col items-end gap-2">
      <form action={formAction}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="broadcastId" value={broadcastId} />
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
          {pending
            ? isAr
              ? "جارٍ إعادة الجدولة..."
              : "Re-queueing..."
            : isAr
              ? `إعادة إرسال الفاشل (${retryableFailedCount})`
              : `Retry Failed Telegram (${retryableFailedCount})`}
        </Button>
      </form>
      {state.status !== "idle" && state.message ? (
        <Alert variant={state.status === "success" ? "success" : "danger"} className="text-xs">
          {state.message}
        </Alert>
      ) : null}
    </div>
  );
}
