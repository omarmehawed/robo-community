export const SUPPORTED_TEMPLATE_VARIABLES = [
  "memberName",
  "eventTitle",
  "taskTitle",
  "competitionTitle",
  "pointsAmount",
  "rankName",
  "announcementTitle",
  "actionUrl",
] as const;

export type TemplateVariable = (typeof SUPPORTED_TEMPLATE_VARIABLES)[number];

const VARIABLE_REGEX = /\{\{([^}]+)\}\}/g;

export function escapeTelegramHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Validates that a template body contains only supported allow-listed variables.
 * Never executes arbitrary expressions or JavaScript.
 */
export function validateTemplateVariables(
  body: string,
  allowed: readonly string[] = SUPPORTED_TEMPLATE_VARIABLES,
): { valid: boolean; unsupported: string[] } {
  const unsupported = new Set<string>();
  const allowedSet = new Set(allowed);

  for (const match of body.matchAll(VARIABLE_REGEX)) {
    const varName = match[1]?.trim();
    if (varName && !allowedSet.has(varName)) {
      unsupported.add(varName);
    }
  }
  return { valid: unsupported.size === 0, unsupported: Array.from(unsupported) };
}

export function renderSafeTelegramTemplate(
  body: string,
  values: Record<string, string | number | undefined>,
): string {
  const escapedBody = escapeTelegramHtml(body);
  return escapedBody.replace(VARIABLE_REGEX, (_full, rawKey: string) => {
    const key = rawKey.trim();
    const val = values[key];
    return val === undefined ? "" : escapeTelegramHtml(String(val));
  });
}

/**
 * Exponential backoff schedule for retryable Telegram delivery errors:
 * attempt 1 -> 60s, attempt 2 -> 5m, attempt 3 -> 30m, attempt 4 -> 2h.
 * Respects Telegram `retry_after` when greater than the computed backoff.
 */
export function computeRetryDelayMs(attemptCount: number, retryAfterSeconds?: number): number {
  const scheduleSeconds = [60, 300, 1800, 7200];
  const idx = Math.min(Math.max(0, attemptCount - 1), scheduleSeconds.length - 1);
  const baseSeconds = scheduleSeconds[idx] ?? 7200;
  const effectiveSeconds = retryAfterSeconds
    ? Math.max(baseSeconds, retryAfterSeconds)
    : baseSeconds;
  return effectiveSeconds * 1000;
}
