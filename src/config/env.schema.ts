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
