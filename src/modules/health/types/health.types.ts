export type ServiceStatus = "up" | "down";

export interface HealthReport {
  status: "ok" | "degraded";
  timestamp: string;
  checks: {
    application: ServiceStatus;
    database: {
      status: ServiceStatus;
      latencyMs: number;
    };
  };
}
