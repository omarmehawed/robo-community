import { describe, expect, it } from "vitest";
import { checkDatabaseConnection, createIsolatedPrismaClient } from "@/lib/prisma";
import { getHealthReport } from "@/modules/health";

describe("Health module and Prisma integration", () => {
  it("reports degraded status safely when the database probe fails", async () => {
    const report = await getHealthReport({
      checkDatabase: async () => ({ status: "down", latencyMs: 12 }),
    });

    expect(report.status).toBe("degraded");
    expect(report.checks.application).toBe("up");
    expect(report.checks.database.status).toBe("down");
  });

  it("fails safely when connecting to an unreachable PostgreSQL port", async () => {
    const { client, disconnect } = createIsolatedPrismaClient(
      "postgresql://robo_app:invalid@127.0.0.1:1/robo_test?connect_timeout=1",
    );
    try {
      const result = await checkDatabaseConnection(client);
      expect(result.status).toBe("down");
    } finally {
      await disconnect();
    }
  });

  const testDbUrl = process.env.TEST_DATABASE_URL;
  const runLiveDbTest = testDbUrl ? it : it.skip;

  runLiveDbTest("executes basic Prisma queries against TEST_DATABASE_URL", async () => {
    const { client, disconnect } = createIsolatedPrismaClient(testDbUrl!);
    try {
      const health = await checkDatabaseConnection(client);
      expect(health.status).toBe("up");

      const rows = await client.$transaction(async (tx) => {
        return tx.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
      });
      expect(rows[0]?.ok).toBe(1);
    } finally {
      await disconnect();
    }
  });
});
