import "server-only";
import { checkDatabaseConnection, getPrismaClient } from "@/lib/prisma";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

export interface AdminOverviewData {
  systemStatus: {
    applicationStatus: "operational";
    databaseStatus: "connected" | "degraded";
    databaseLatencyMs: number | null;
    environment: string;
    authenticationMode: "postgresql_opaque_sessions";
  };
  stats: {
    totalUsers: number;
    activeUsers: number;
    activeSessions: number;
    totalRoles: number;
    totalPermissions: number;
    contactSubmissions: number;
    auditLogEntries: number;
  };
  recentAuditEvents: {
    id: string;
    action: string;
    result: "SUCCESS" | "FAILURE" | "DENIED";
    targetType: string | null;
    targetId: string | null;
    actorUsername: string | null;
    createdAt: Date;
  }[];
}

/**
 * Loads real, database-backed Admin Overview metrics and system status.
 * Never fabricates statistics or exposes credentials/secrets.
 */
export async function getAdminOverviewData(actor: AuthPrincipal): Promise<AdminOverviewData> {
  assertPermission(actor, PERMISSIONS.ADMIN_DASHBOARD_VIEW);

  const prisma = getPrismaClient();
  const now = new Date();

  const [
    dbHealth,
    totalUsers,
    activeUsers,
    activeSessions,
    totalRoles,
    totalPermissions,
    contactSubmissions,
    auditLogEntries,
    recentLogs,
  ] = await Promise.all([
    checkDatabaseConnection(),
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.session.count({ where: { revokedAt: null, expiresAt: { gt: now } } }),
    prisma.role.count(),
    prisma.permission.count(),
    prisma.contactSubmission.count(),
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        actor: {
          select: { username: true },
        },
      },
    }),
  ]);

  return {
    systemStatus: {
      applicationStatus: "operational",
      databaseStatus: dbHealth.status === "up" ? "connected" : "degraded",
      databaseLatencyMs: dbHealth.latencyMs ?? null,
      environment: process.env.NODE_ENV ?? "development",
      authenticationMode: "postgresql_opaque_sessions",
    },
    stats: {
      totalUsers,
      activeUsers,
      activeSessions,
      totalRoles,
      totalPermissions,
      contactSubmissions,
      auditLogEntries,
    },
    recentAuditEvents: recentLogs.map((log) => ({
      id: log.id,
      action: log.action,
      result: log.result,
      targetType: log.targetType,
      targetId: log.targetId,
      actorUsername: log.actor?.username ?? null,
      createdAt: log.createdAt,
    })),
  };
}
