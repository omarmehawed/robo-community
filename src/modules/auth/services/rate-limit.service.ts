import "server-only";
import { getPrismaClient } from "@/lib/prisma";

export interface RateLimitPolicy {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs: number;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export const AUTH_RATE_LIMITS = {
  LOGIN_BY_IP: {
    maxAttempts: 10,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  },
  LOGIN_BY_ACCOUNT: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  },
  RECOVERY_BY_IP: {
    maxAttempts: 5,
    windowMs: 30 * 60 * 1000,
    blockDurationMs: 30 * 60 * 1000,
  },
  TOKEN_ACTION_BY_IP: {
    maxAttempts: 10,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  },
} as const satisfies Record<string, RateLimitPolicy>;

/**
 * Checks whether a rate-limit bucket is currently blocked without incrementing it.
 */
export async function checkRateLimit(bucketKey: string): Promise<RateLimitCheckResult> {
  const prisma = getPrismaClient();
  const now = new Date();
  const existing = await prisma.authRateLimit.findUnique({
    where: { bucketKey },
  });

  if (!existing || !existing.blockedUntil || existing.blockedUntil <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existing.blockedUntil.getTime() - now.getTime()) / 1000),
  );
  return { allowed: false, retryAfterSeconds };
}

/**
 * Records an attempt in PostgreSQL so rate limits are consistent across serverless instances.
 */
export async function consumeRateLimit(
  bucketKey: string,
  policy: RateLimitPolicy,
): Promise<RateLimitCheckResult> {
  const prisma = getPrismaClient();
  const now = new Date();
  const existing = await prisma.authRateLimit.findUnique({
    where: { bucketKey },
  });

  if (existing?.blockedUntil && existing.blockedUntil > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.blockedUntil.getTime() - now.getTime()) / 1000),
    );
    return { allowed: false, retryAfterSeconds };
  }

  const windowExpired =
    !existing || now.getTime() - existing.windowStart.getTime() > policy.windowMs;
  const nextCount = windowExpired ? 1 : existing.count + 1;
  const nextWindowStart = windowExpired ? now : existing.windowStart;
  const shouldBlock = nextCount >= policy.maxAttempts;
  const blockedUntil = shouldBlock ? new Date(now.getTime() + policy.blockDurationMs) : null;

  await prisma.authRateLimit.upsert({
    where: { bucketKey },
    update: {
      count: nextCount,
      windowStart: nextWindowStart,
      blockedUntil,
    },
    create: {
      bucketKey,
      count: nextCount,
      windowStart: nextWindowStart,
      blockedUntil,
    },
  });

  if (shouldBlock) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(policy.blockDurationMs / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function clearRateLimit(bucketKey: string): Promise<void> {
  const prisma = getPrismaClient();
  await prisma.authRateLimit.deleteMany({
    where: { bucketKey },
  });
}
