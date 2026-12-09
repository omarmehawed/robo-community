import "server-only";
import { type DeliveryErrorCategory } from "@/generated/prisma/client";

export interface TelegramBotIdentity {
  id: number;
  is_bot: boolean;
  first_name: string;
  username?: string;
}

export interface TelegramWebhookInfo {
  url: string;
  has_custom_certificate: boolean;
  pending_update_count: number;
  last_error_date?: number;
  last_error_message?: string;
}

export interface TelegramApiCallResult<T> {
  ok: boolean;
  result?: T;
  httpStatus: number;
  errorCategory: DeliveryErrorCategory;
  retryable: boolean;
  retryAfterSeconds?: number;
  safeErrorMessage?: string;
}

export function classifyTelegramHttpError(
  httpStatus: number,
  description?: string,
): { category: DeliveryErrorCategory; retryable: boolean } {
  const desc = (description ?? "").toLowerCase();
  if (httpStatus === 429) {
    return { category: "RATE_LIMITED", retryable: true };
  }
  if (httpStatus >= 500 || httpStatus === 0) {
    return { category: "NETWORK_TRANSIENT", retryable: true };
  }
  if (httpStatus === 401) {
    return { category: "UNAUTHORIZED", retryable: false };
  }
  if (httpStatus === 403 || desc.includes("blocked") || desc.includes("kicked")) {
    return { category: "BOT_BLOCKED", retryable: false };
  }
  if (httpStatus === 404 || desc.includes("chat not found") || desc.includes("user not found")) {
    return { category: "INVALID_DESTINATION", retryable: false };
  }
  if (httpStatus === 400) {
    return { category: "BAD_REQUEST", retryable: false };
  }
  return { category: "UNKNOWN", retryable: false };
}

/**
 * Calls the official hosted Telegram Bot API (`https://api.telegram.org`).
 * Never includes the bot token in any returned error message.
 */
export async function callTelegramBotApi<T>(
  botToken: string,
  method: string,
  payload?: Record<string, unknown>,
  apiBaseUrl = "https://api.telegram.org",
): Promise<TelegramApiCallResult<T>> {
  const base = apiBaseUrl.replace(/\/$/, "");
  const endpoint = `${base}/bot${botToken}/${method}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload ?? {}),
      signal: AbortSignal.timeout(12_000),
    });

    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      result?: T;
      description?: string;
      parameters?: { retry_after?: number };
    } | null;

    if (res.ok && data?.ok) {
      return {
        ok: true,
        ...(data.result !== undefined ? { result: data.result } : {}),
        httpStatus: res.status,
        errorCategory: "NONE",
        retryable: false,
      };
    }

    const classified = classifyTelegramHttpError(res.status, data?.description);
    return {
      ok: false,
      httpStatus: res.status,
      errorCategory: classified.category,
      retryable: classified.retryable,
      ...(data?.parameters?.retry_after !== undefined
        ? { retryAfterSeconds: data.parameters.retry_after }
        : {}),
      safeErrorMessage: (data?.description ?? `Telegram API HTTP ${res.status}`).slice(0, 300),
    };
  } catch {
    return {
      ok: false,
      httpStatus: 0,
      errorCategory: "NETWORK_TRANSIENT",
      retryable: true,
      safeErrorMessage: "Network timeout or unreachable Telegram Bot API.",
    };
  }
}

export function getTelegramBotMe(botToken: string, apiBaseUrl?: string) {
  return callTelegramBotApi<TelegramBotIdentity>(botToken, "getMe", {}, apiBaseUrl);
}

export function getTelegramWebhookInfo(botToken: string, apiBaseUrl?: string) {
  return callTelegramBotApi<TelegramWebhookInfo>(botToken, "getWebhookInfo", {}, apiBaseUrl);
}

export function setTelegramWebhook(
  botToken: string,
  webhookUrl: string,
  secretToken: string,
  apiBaseUrl?: string,
) {
  return callTelegramBotApi<boolean>(
    botToken,
    "setWebhook",
    {
      url: webhookUrl,
      secret_token: secretToken,
      allowed_updates: ["message", "my_chat_member"],
    },
    apiBaseUrl,
  );
}

export function deleteTelegramWebhook(botToken: string, apiBaseUrl?: string) {
  return callTelegramBotApi<boolean>(botToken, "deleteWebhook", {}, apiBaseUrl);
}

export interface TelegramUpdateItem {
  update_id: number;
  message?: {
    text?: string;
    from?: { id?: number; username?: string };
    chat?: { id?: number; type?: string };
  };
}

export function getTelegramUpdates(botToken: string, offset?: number, apiBaseUrl?: string) {
  return callTelegramBotApi<TelegramUpdateItem[]>(
    botToken,
    "getUpdates",
    {
      ...(offset !== undefined ? { offset } : {}),
      limit: 20,
      timeout: 0,
      allowed_updates: ["message"],
    },
    apiBaseUrl,
  );
}

export function sendTelegramMessage(
  botToken: string,
  chatId: string | number | bigint,
  htmlText: string,
  apiBaseUrl?: string,
  inlineButton?: { text: string; url: string } | null,
) {
  const payload: Record<string, unknown> = {
    chat_id: String(chatId),
    text: htmlText,
    parse_mode: "HTML",
    disable_web_page_preview: true,
  };

  if (inlineButton && /^https:\/\//i.test(inlineButton.url)) {
    payload.reply_markup = {
      inline_keyboard: [[{ text: inlineButton.text, url: inlineButton.url }]],
    };
  }

  return callTelegramBotApi<{ message_id: number }>(botToken, "sendMessage", payload, apiBaseUrl);
}
