import { z } from "zod";

export const logLevelValues = ["debug", "info", "warn", "error", "fatal"] as const;
export type LogLevel = (typeof logLevelValues)[number];

export const nodeEnvValues = ["development", "test", "production"] as const;
export type NodeEnv = (typeof nodeEnvValues)[number];

const postgresUrlSchema = z
  .string()
  .min(1, "Must be a non-empty PostgreSQL connection URL")
  .refine(
    (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "Must start with postgres:// or postgresql://",
  );

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url("Must be a valid URL"),
});

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(nodeEnvValues).default("development"),
  APP_URL: z.url("Must be a valid URL"),
  NEXT_PUBLIC_APP_URL: z.url("Must be a valid URL"),
  DATABASE_URL: postgresUrlSchema,
  DIRECT_URL: postgresUrlSchema.optional(),
  TEST_DATABASE_URL: postgresUrlSchema.optional(),
  LOG_LEVEL: z.enum(logLevelValues).optional(),
  // Phase 11 — Cloudflare R2 Durable Object Storage (optional when not yet provisioned)
  R2_ACCOUNT_ID: z.string().min(1).optional(),
  R2_ACCESS_KEY_ID: z.string().min(1).optional(),
  R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  R2_BUCKET_NAME: z.string().min(1).optional(),
  R2_ENDPOINT: z.url("Must be a valid URL").optional(),
  R2_PUBLIC_BASE_URL: z.url("Must be a valid URL").optional(),
  R2_MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(100).optional(),
  // Telegram Bot API (configured exclusively in .env; never entered or exposed in the UI)
  TELEGRAM_BOT_TOKEN: z.string().min(10).optional(),
  TELEGRAM_BOT_USERNAME: z.string().min(1).max(64).optional(),
  TELEGRAM_BOT_NAME: z.string().min(1).max(120).optional(),
  TELEGRAM_WEBHOOK_SECRET: z.string().min(8).optional(),
  // Optional Encrypted Secret Storage & Serverless Cron Dispatch
  SECRET_ENCRYPTION_KEY: z.string().min(32).optional(),
  SECRET_ENCRYPTION_KEY_VERSION: z.string().min(1).max(16).optional(),
  SECRET_ENCRYPTION_PREVIOUS_KEYS: z.string().optional(),
  CRON_SECRET: z.string().min(16).optional(),
});

export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvValidationError extends Error {
  public readonly missingOrInvalidKeys: readonly string[];

  constructor(issues: readonly { key: string; message: string }[]) {
    const summary = issues.map((issue) => `  - ${issue.key}: ${issue.message}`).join("\n");
    super(`Environment configuration validation failed:\n${summary}`);
    this.name = "EnvValidationError";
    this.missingOrInvalidKeys = issues.map((issue) => issue.key);
  }
}

function formatZodIssues(error: z.ZodError): { key: string; message: string }[] {
  return error.issues.map((issue) => ({
    key: issue.path.length > 0 ? issue.path.join(".") : "ENV",
    message: issue.message,
  }));
}

export function parseServerEnv(raw: Record<string, string | undefined>): ServerEnv {
  // Normalize empty strings to undefined so optional variables left blank in .env don't fail
  const normalized: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(raw)) {
    normalized[key] = value === "" ? undefined : value;
  }

  const result = serverEnvSchema.safeParse(normalized);
  if (!result.success) {
    throw new EnvValidationError(formatZodIssues(result.error));
  }
  return result.data;
}

export function parseClientEnv(raw: Record<string, string | undefined>): ClientEnv {
  const result = clientEnvSchema.safeParse(raw);
  if (!result.success) {
    throw new EnvValidationError(formatZodIssues(result.error));
  }
  return result.data;
}
