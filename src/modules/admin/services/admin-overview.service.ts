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
    activeMembers: number;
    inactiveMembers: number;
    alumniMembers: number;
    totalCommittees: number;
    activeLeadershipCount: number;
    membersPerCommittee: {
      slug: string;
      code: string;
      nameEn: string;
      nameAr: string;
      activeCount: number;
    }[];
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
    activeMembers,
    inactiveMembers,
    alumniMembers,
    activeLeadershipCount,
    committees,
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
    prisma.member.count({ where: { status: "ACTIVE" } }),
    prisma.member.count({ where: { status: "INACTIVE" } }),
    prisma.member.count({ where: { status: "ALUMNI" } }),
    prisma.leadershipAssignment.count({
      where: { endedAt: null, member: { status: "ACTIVE" } },
    }),
    prisma.committee.findMany({
      orderBy: { code: "asc" },
      include: {
        memberships: {
          where: { endedAt: null, member: { status: "ACTIVE" } },
          select: { id: true },
        },
      },
    }),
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
      activeMembers,
      inactiveMembers,
      alumniMembers,
      totalCommittees: committees.length,
      activeLeadershipCount,
      membersPerCommittee: committees.map((c) => ({
        slug: c.slug,
        code: c.code,
        nameEn: c.nameEn,
        nameAr: c.nameAr,
        activeCount: c.memberships.length,
      })),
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
