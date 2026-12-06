import "server-only";
import { parseServerEnv, type ServerEnv } from "./env.schema";

let cachedServerEnv: ServerEnv | null = null;

/**
 * Returns the validated server environment configuration.
 * Throws EnvValidationError with variable names only (never secret values) if invalid.
 */
export function getServerEnv(): ServerEnv {
  if (!cachedServerEnv) {
    cachedServerEnv = parseServerEnv(process.env);
  }
  return cachedServerEnv;
}

/**
 * Validates environment variables eagerly (called from instrumentation.ts at startup).
 */
export function validateServerEnv(): ServerEnv {
  cachedServerEnv = parseServerEnv(process.env);
  return cachedServerEnv;
}

export type { ServerEnv };
