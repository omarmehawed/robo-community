import { parseClientEnv, type ClientEnv } from "./env.schema";

/**
 * Safe to import in both Server and Client Components.
 * Only exposes explicitly prefixed NEXT_PUBLIC_* variables.
 */
export function getClientEnv(): ClientEnv {
  return parseClientEnv({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
}

export type { ClientEnv };
