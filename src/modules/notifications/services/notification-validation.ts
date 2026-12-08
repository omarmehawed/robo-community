import { ValidationError } from "@/lib/errors";

export const TELEGRAM_MAX_MESSAGE_LENGTH = 4096;

export function escapeTelegramHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Validates optional notification action URLs:
 * - Internal ROBO routes must start with a single `/` (rejecting `//` protocol-relative URLs).
 * - External URLs must use `https://` only (rejecting `http://`, `javascript:`, `data:`).
 */
export function validateNotificationActionUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || rawUrl.trim().length === 0) {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length > 500) {
    throw new ValidationError("Action URL must be at most 500 characters.");
  }
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || /[\s<>"]/.test(trimmed)) {
      throw new ValidationError("Internal action URL must be a valid relative application path.");
    }
    return trimmed;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError("Action URL must be a valid internal path (/...) or HTTPS URL.");
  }
  if (parsed.protocol !== "https:") {
    throw new ValidationError("External action URLs must use HTTPS.");
  }
  return parsed.toString();
}

export function resolveLocalizedNotificationText(
  content: {
    titleEn: string;
    titleAr: string;
    bodyEn: string;
    bodyAr: string;
    actionLabelEn?: string | null;
    actionLabelAr?: string | null;
  },
  preferredLocale: string,
): { title: string; body: string; actionLabel: string | null } {
  const wantAr = preferredLocale === "ar";
  const title = wantAr
    ? content.titleAr.trim() || content.titleEn.trim()
    : content.titleEn.trim() || content.titleAr.trim();
  const body = wantAr
    ? content.bodyAr.trim() || content.bodyEn.trim()
    : content.bodyEn.trim() || content.bodyAr.trim();
  const actionLabel = wantAr
    ? content.actionLabelAr?.trim() || content.actionLabelEn?.trim() || null
    : content.actionLabelEn?.trim() || content.actionLabelAr?.trim() || null;

  return { title, body, actionLabel };
}

/**
 * Builds Telegram-safe HTML text and strictly enforces Telegram's 4096-character limit
 * without silent truncation.
 */
export function buildSafeTelegramBroadcastHtml(title: string, body: string): string {
  const safeTitle = escapeTelegramHtml(title.trim());
  const safeBody = escapeTelegramHtml(body.trim());
  const html = `<b>${safeTitle}</b>\n\n${safeBody}`;
  if (html.length > TELEGRAM_MAX_MESSAGE_LENGTH) {
    throw new ValidationError(
      `Formatted Telegram message exceeds the ${TELEGRAM_MAX_MESSAGE_LENGTH}-character Telegram Bot API limit (${html.length} chars). Please shorten the message.`,
    );
  }
  return html;
}
