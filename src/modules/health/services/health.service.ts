import { checkDatabaseConnection, type DatabaseHealthResult } from "@/lib/prisma";
import { type HealthReport } from "../types/health.types";

export interface HealthCheckDependencies {
  checkDatabase?: () => Promise<DatabaseHealthResult>;
}

/**
 * Evaluates application and database readiness without leaking connection details.
 */
export async function getHealthReport(
  dependencies: HealthCheckDependencies = {},
): Promise<HealthReport> {
  const probeDatabase = dependencies.checkDatabase ?? (() => checkDatabaseConnection());
  const database = await probeDatabase();

  return {
    status: database.status === "up" ? "ok" : "degraded",
    timestamp: new Date().toISOString(),
    checks: {
      application: "up",
      database,
    },
  };
}
