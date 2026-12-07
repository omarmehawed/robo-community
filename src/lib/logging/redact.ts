const REDACTED = "[REDACTED]";

const SENSITIVE_KEY_PATTERNS = [
  /pass(word|wd)?/i,
  /secret/i,
  /token/i,
  /authorization/i,
  /cookie/i,
  /api[-_]?key/i,
  /access[-_]?key/i,
  /private[-_]?key/i,
  /database[-_]?url/i,
  /direct[-_]?url/i,
  /connection[-_]?string/i,
];

const CONNECTION_STRING_REGEX = /(postgres(?:ql)?:\/\/)([^:@/\s]+):([^@/\s]+)@/gi;
const TELEGRAM_TOKEN_REGEX = /(?:bot)?\d{8,12}:[A-Za-z0-9_-]{30,}/g;

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

function sanitizeString(value: string): string {
  return value
    .replace(CONNECTION_STRING_REGEX, `$1${REDACTED}@`)
    .replace(TELEGRAM_TOKEN_REGEX, REDACTED);
}

export function redactSensitiveData(value: unknown, seen = new WeakSet<object>()): unknown {
  if (typeof value === "string") {
    return sanitizeString(value);
  }

  if (value === null || typeof value !== "object") {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: sanitizeString(value.message),
    };
  }

  if (seen.has(value)) {
    return "[Circular]";
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item, seen));
  }

  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isSensitiveKey(key)) {
      output[key] = REDACTED;
    } else {
      output[key] = redactSensitiveData(entry, seen);
    }
  }
  return output;
}
