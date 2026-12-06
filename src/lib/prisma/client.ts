import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { getServerEnv } from "@/config/env.server";
import { PrismaClient } from "@/generated/prisma/client";
import { DatabaseError } from "@/lib/errors";

interface GlobalPrismaStore {
  prisma?: PrismaClient;
  pgPool?: Pool;
}

const globalForPrisma = globalThis as unknown as GlobalPrismaStore;

function createPgPool(connectionString: string): Pool {
  // Serverless-friendly pool limits: keep per-isolate connections conservative
  // because Vercel/serverless platforms run behind an external connection pooler.
  const isProduction = process.env.NODE_ENV === "production";

  return new Pool({
    connectionString,
    max: isProduction ? 5 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });
}

function createPrismaClient(connectionString?: string): PrismaClient {
  const url = connectionString ?? getServerEnv().DATABASE_URL;
  const pool = connectionString
    ? createPgPool(url)
    : (globalForPrisma.pgPool ??= createPgPool(url));

  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/**
 * Returns the centralized, lazily initialized PrismaClient singleton.
 * Reused across hot reloads in development and warm serverless invocations in production.
 */
export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

/**
 * Creates an isolated PrismaClient for a specific connection string (used in integration tests).
 */
export function createIsolatedPrismaClient(connectionString: string): {
  client: PrismaClient;
  disconnect: () => Promise<void>;
} {
  const pool = createPgPool(connectionString);
  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter, log: ["error"] });

  return {
    client,
    disconnect: async () => {
      await client.$disconnect();
      await pool.end();
    },
  };
}

export interface DatabaseHealthResult {
  status: "up" | "down";
  latencyMs: number;
}

/**
 * Executes a lightweight `SELECT 1` probe to verify PostgreSQL connectivity.
 * Never throws; returns a structured status so callers can fail safely.
 */
export async function checkDatabaseConnection(
  client?: PrismaClient,
): Promise<DatabaseHealthResult> {
  const startedAt = performance.now();
  try {
    const prisma = client ?? getPrismaClient();
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: "up",
      latencyMs: Math.round(performance.now() - startedAt),
    };
  } catch {
    return {
      status: "down",
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }
}

/**
 * Wraps a database operation so unexpected connection failures surface as DatabaseError.
 */
export async function withDatabaseSafety<T>(
  operation: (prisma: PrismaClient) => Promise<T>,
): Promise<T> {
  try {
    return await operation(getPrismaClient());
  } catch (error: unknown) {
    if (error instanceof DatabaseError) {
      throw error;
    }
    throw new DatabaseError("Database operation failed.", error);
  }
}
