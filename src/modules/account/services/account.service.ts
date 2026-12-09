import "server-only";
import {
  AccountStatus,
  AuditResult,
  NotificationCategory,
  SystemRole,
  UserDateFormat,
  UserThemePreference,
  UserTimeFormat,
} from "@/generated/prisma/client";
import { CACHE_TAGS, invalidatePublicCache } from "@/lib/cache/public-cache";
import { AuthenticationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { parseUserAgentSummary, type ParsedUserAgent } from "@/lib/user-agent";
import { recordAuditEvent } from "@/modules/audit";
import {
  clearSessionCookie,
  revokeAllUserSessions,
  revokeSessionById,
  verifyPassword,
  type AuthSessionContext,
} from "@/modules/auth-server";
import { dispatchSystemTelegramEvent } from "@/modules/telegram-server";
import {
  DEFAULT_IN_APP_NOTIFICATION_PREFS,
  filterInAppNotificationsByPrefs,
  normalizeInAppNotificationPrefs,
  type InAppNotificationCategory,
  type InAppNotificationPreferences,
} from "../constants/notification-preferences";

export interface AccountRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface OwnSessionSummary {
  id: string;
  isCurrent: boolean;
  createdAt: Date;
  lastSeenAt: Date;
  expiresAt: Date;
  rememberMe: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  parsedUa: ParsedUserAgent;
}

export interface OwnAccountSettingsData {
  profile: {
    id: string;
    username: string;
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    displayName: string;
    phone: string | null;
    bio: string | null;
    avatarFileId: string | null;
    systemRole: SystemRole;
    status: AccountStatus;
    mustChangePassword: boolean;
    passwordChangedAt: Date | null;
    lastLoginAt: Date | null;
    createdAt: Date;
    memberCode: string | null;
    membershipStatus: string | null;
    committeeNameEn: string | null;
    committeeNameAr: string | null;
    functionalRole: string | null;
  };
  preferences: {
    locale: "en" | "ar";
    timezone: string;
    dateFormat: UserDateFormat;
    timeFormat: UserTimeFormat;
    theme: UserThemePreference;
    inAppNotifications: InAppNotificationPreferences;
  };
  sessions: OwnSessionSummary[];
  recentExports: Array<{
    id: string;
    format: string;
    status: string;
    createdAt: Date;
  }>;
}

export interface InAppNotificationFeedItem {
  id: string;
  category: InAppNotificationCategory;
  titleEn: string;
  titleAr: string;
  detail: string;
  createdAt: Date;
}

export async function getOwnAccountSettings(
  actor: AuthSessionContext,
): Promise<OwnAccountSettingsData> {
  const prisma = getPrismaClient();
  const now = new Date();

  const [user, sessions, recentExports] = await Promise.all([
    prisma.user.findUnique({
      where: { id: actor.userId },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        displayName: true,
        phone: true,
        bio: true,
        avatarFileId: true,
        systemRole: true,
        status: true,
        mustChangePassword: true,
        passwordChangedAt: true,
        lastLoginAt: true,
        createdAt: true,
        preference: true,
        memberProfile: {
          select: {
            memberCode: true,
            status: true,
            committeeMemberships: {
              where: { endedAt: null },
              take: 1,
              include: { committee: { select: { nameEn: true, nameAr: true } } },
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              take: 1,
              select: { roleKey: true },
            },
          },
        },
      },
    }),
    prisma.session.findMany({
      where: { userId: actor.userId, revokedAt: null, expiresAt: { gt: now } },
      orderBy: { lastSeenAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        lastSeenAt: true,
        expiresAt: true,
        rememberMe: true,
        ipAddress: true,
        userAgent: true,
      },
    }),
    prisma.userDataExportRequest.findMany({
      where: { userId: actor.userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        format: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  if (!user) {
    throw new NotFoundError("Account not found.");
  }

  const pref = user.preference;
  const committee = user.memberProfile?.committeeMemberships[0]?.committee ?? null;
  const functionalRole = user.memberProfile?.functionalRoleAssignments[0]?.roleKey ?? null;

  return {
    profile: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      phone: user.phone,
      bio: user.bio,
      avatarFileId: user.avatarFileId,
      systemRole: user.systemRole,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      passwordChangedAt: user.passwordChangedAt,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      memberCode: user.memberProfile?.memberCode ?? null,
      membershipStatus: user.memberProfile?.status ?? null,
      committeeNameEn: committee?.nameEn ?? null,
      committeeNameAr: committee?.nameAr ?? null,
      functionalRole,
    },
    preferences: {
      locale: pref?.locale === "ar" ? "ar" : "en",
      timezone: pref?.timezone ?? "Africa/Cairo",
      dateFormat: pref?.dateFormat ?? UserDateFormat.DD_MM_YYYY,
      timeFormat: pref?.timeFormat ?? UserTimeFormat.H12,
      theme: pref?.theme ?? UserThemePreference.LIGHT,
      inAppNotifications: normalizeInAppNotificationPrefs(pref?.notificationPrefs),
    },
    sessions: sessions.map((s) => ({
      ...s,
      isCurrent: s.id === actor.sessionId,
      parsedUa: parseUserAgentSummary(s.userAgent),
    })),
    recentExports,
  };
}

export async function setOwnAvatarFile(
  actor: AuthSessionContext,
  avatarFileId: string,
  meta: { sizeBytes: number; mimeType: string },
): Promise<void> {
  await getPrismaClient().user.update({
    where: { id: actor.userId },
    data: { avatarFileId },
  });
  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_AVATAR_UPDATED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    metadata: { avatarFileId, sizeBytes: meta.sizeBytes, mimeType: meta.mimeType },
  });
}

export async function removeOwnAvatarFile(actor: AuthSessionContext): Promise<void> {
  await getPrismaClient().user.update({
    where: { id: actor.userId },
    data: { avatarFileId: null },
  });
  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_AVATAR_REMOVED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
  });
}

export async function updateOwnProfile(
  actor: AuthSessionContext,
  input: {
    firstName: string;
    lastName: string;
    phone?: string | null | undefined;
    bio?: string | null | undefined;
  },
  meta: AccountRequestMeta,
): Promise<void> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  if (firstName.length < 1 || firstName.length > 80) {
    throw new ValidationError("First name must be between 1 and 80 characters.");
  }
  if (lastName.length < 1 || lastName.length > 80) {
    throw new ValidationError("Last name must be between 1 and 80 characters.");
  }

  const displayName = `${firstName} ${lastName}`.trim().slice(0, 160);
  const phone = input.phone?.trim() ? input.phone.trim().slice(0, 32) : null;
  const bio = input.bio?.trim() ? input.bio.trim().slice(0, 500) : null;

  await getPrismaClient().user.update({
    where: { id: actor.userId },
    data: {
      firstName,
      lastName,
      displayName,
      phone,
      bio,
    },
  });
  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_PROFILE_UPDATED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function updateOwnPreferences(
  actor: AuthSessionContext,
  input: {
    locale?: "en" | "ar" | undefined;
    timezone?: string | undefined;
    dateFormat?: UserDateFormat | undefined;
    timeFormat?: UserTimeFormat | undefined;
    theme?: UserThemePreference | undefined;
    inAppNotifications?: Partial<InAppNotificationPreferences> | undefined;
  },
  meta: AccountRequestMeta,
): Promise<{ theme: UserThemePreference; locale: "en" | "ar" }> {
  const prisma = getPrismaClient();
  const existing = await prisma.userPreference.findUnique({
    where: { userId: actor.userId },
  });

  const nextLocale: "en" | "ar" =
    input.locale === "ar" || input.locale === "en"
      ? input.locale
      : existing?.locale === "ar"
        ? "ar"
        : "en";

  const rawTz = input.timezone?.trim();
  const nextTimezone = rawTz && rawTz.length <= 64 ? rawTz : (existing?.timezone ?? "Africa/Cairo");
  const nextDateFormat = input.dateFormat ?? existing?.dateFormat ?? UserDateFormat.DD_MM_YYYY;
  const nextTimeFormat = input.timeFormat ?? existing?.timeFormat ?? UserTimeFormat.H12;
  const nextTheme = input.theme ?? existing?.theme ?? UserThemePreference.LIGHT;

  const currentNotif = normalizeInAppNotificationPrefs(existing?.notificationPrefs);
  const nextNotif: InAppNotificationPreferences = input.inAppNotifications
    ? {
        ...currentNotif,
        ...input.inAppNotifications,
      }
    : currentNotif;

  await prisma.userPreference.upsert({
    where: { userId: actor.userId },
    create: {
      userId: actor.userId,
      locale: nextLocale,
      timezone: nextTimezone,
      dateFormat: nextDateFormat,
      timeFormat: nextTimeFormat,
      theme: nextTheme,
      notificationPrefs: { inApp: nextNotif },
    },
    update: {
      locale: nextLocale,
      timezone: nextTimezone,
      dateFormat: nextDateFormat,
      timeFormat: nextTimeFormat,
      theme: nextTheme,
      notificationPrefs: { inApp: nextNotif },
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_PREFERENCES_UPDATED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      locale: nextLocale,
      theme: nextTheme,
      dateFormat: nextDateFormat,
      timeFormat: nextTimeFormat,
      inAppNotifications: nextNotif,
    },
  });

  return { theme: nextTheme, locale: nextLocale };
}

export async function getOwnInAppNotificationFeed(actor: AuthSessionContext): Promise<{
  preferences: InAppNotificationPreferences;
  items: InAppNotificationFeedItem[];
  suppressedCount: number;
}> {
  const prisma = getPrismaClient();
  const [pref, recentSecurityLogs] = await Promise.all([
    prisma.userPreference.findUnique({
      where: { userId: actor.userId },
      select: { notificationPrefs: true },
    }),
    prisma.auditLog.findMany({
      where: {
        OR: [{ actorUserId: actor.userId }, { targetType: "User", targetId: actor.userId }],
        action: {
          in: [
            "AUTH_PASSWORD_CHANGED",
            "ACCOUNT_DATA_EXPORTED",
            "ACCOUNT_SESSION_REVOKED",
            "ACCOUNT_OTHER_SESSIONS_REVOKED",
            "ADMIN_USER_FUNCTIONAL_ROLE_UPDATED",
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, action: true, createdAt: true },
    }),
  ]);

  const preferences = pref
    ? normalizeInAppNotificationPrefs(pref.notificationPrefs)
    : { ...DEFAULT_IN_APP_NOTIFICATION_PREFS };

  const allItems: InAppNotificationFeedItem[] = recentSecurityLogs.map((log) => ({
    id: log.id,
    category:
      log.action === "ADMIN_USER_FUNCTIONAL_ROLE_UPDATED"
        ? "committeeAnnouncements"
        : "securityAlerts",
    titleEn: log.action.replace(/_/g, " "),
    titleAr: log.action.replace(/_/g, " "),
    detail: log.action,
    createdAt: log.createdAt,
  }));

  const filtered = filterInAppNotificationsByPrefs(allItems, preferences);
  return {
    preferences,
    items: filtered,
    suppressedCount: allItems.length - filtered.length,
  };
}

export async function revokeOwnSession(
  actor: AuthSessionContext,
  sessionId: string,
  meta: AccountRequestMeta,
): Promise<void> {
  if (sessionId === actor.sessionId) {
    throw new ValidationError("Use Sign Out to end your current session.");
  }

  await revokeSessionById(sessionId, actor.userId);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_SESSION_REVOKED",
    targetType: "Session",
    targetId: sessionId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function revokeAllOwnSessionsIncludingCurrent(
  actor: AuthSessionContext,
  meta: AccountRequestMeta,
): Promise<void> {
  await revokeAllUserSessions(actor.userId);
  await clearSessionCookie();

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_ALL_SESSIONS_LOGGED_OUT",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function revokeAllOtherOwnSessions(
  actor: AuthSessionContext,
  meta: AccountRequestMeta,
): Promise<{ revokedCount: number }> {
  const result = await getPrismaClient().session.updateMany({
    where: {
      userId: actor.userId,
      id: { not: actor.sessionId },
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_OTHER_SESSIONS_REVOKED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { revokedCount: result.count },
  });

  await dispatchSystemTelegramEvent({
    templateKey: "AUTH_OTHER_SESSIONS_REVOKED",
    eventKey: "auth.other_sessions.revoked",
    category: "AUTHENTICATION",
    notificationCategory: NotificationCategory.ACCOUNT_SECURITY,
    recipientUserIds: [actor.userId],
    affectedUserId: actor.userId,
    actorUserId: actor.userId,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    recordSecurityEvent: true,
    metadata: { revokedCount: result.count },
    variables: {
      user_name: actor.displayName,
      revoked_sessions_count: result.count,
      timestamp: new Date().toISOString(),
    },
  });

  return { revokedCount: result.count };
}

/**
 * Generates a self-only structured JSON export of the authenticated user's own data.
 * Explicitly excludes passwordHash, session/activation/reset tokens, internal secrets,
 * internal admin notes, and any other user's data.
 */
export async function exportOwnDataJson(
  actor: AuthSessionContext,
  meta: AccountRequestMeta,
): Promise<{ json: string; filename: string }> {
  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: {
      id: true,
      username: true,
      email: true,
      firstName: true,
      lastName: true,
      displayName: true,
      phone: true,
      bio: true,
      systemRole: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
      preference: {
        select: {
          locale: true,
          timezone: true,
          dateFormat: true,
          timeFormat: true,
          theme: true,
          notificationPrefs: true,
        },
      },
      memberProfile: {
        select: {
          memberCode: true,
          fullNameEn: true,
          fullNameAr: true,
          status: true,
          joinedAt: true,
          committeeMemberships: {
            orderBy: { startedAt: "desc" },
            select: {
              startedAt: true,
              endedAt: true,
              committee: { select: { code: true, nameEn: true, nameAr: true } },
            },
          },
          functionalRoleAssignments: {
            orderBy: { startedAt: "desc" },
            select: {
              roleKey: true,
              startedAt: true,
              endedAt: true,
            },
          },
          pointLedger: {
            orderBy: { createdAt: "desc" },
            take: 200,
            select: {
              delta: true,
              reason: true,
              createdAt: true,
            },
          },
          achievements: {
            orderBy: { awardedAt: "desc" },
            take: 100,
            select: {
              awardedAt: true,
              achievement: { select: { key: true, titleEn: true, titleAr: true } },
            },
          },
        },
      },
    },
  });

  if (!user) {
    throw new NotFoundError("Account not found.");
  }

  const ownAuditEvents = await prisma.auditLog.findMany({
    where: { actorUserId: actor.userId },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      action: true,
      targetType: true,
      result: true,
      createdAt: true,
    },
  });

  const exportedAt = new Date();
  const payload = {
    exportedAt: exportedAt.toISOString(),
    formatVersion: "1.0",
    account: {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      phone: user.phone,
      bio: user.bio,
      systemRole: user.systemRole,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    preferences: user.preference ?? null,
    membership: user.memberProfile ?? null,
    recentOwnActivity: ownAuditEvents,
  };

  await prisma.userDataExportRequest.create({
    data: {
      userId: actor.userId,
      format: "JSON",
      status: "COMPLETED",
      ipAddress: meta.ipAddress ?? null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_DATA_EXPORTED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  const dateStamp = exportedAt.toISOString().slice(0, 10);
  return {
    json: `${JSON.stringify(payload, null, 2)}\n`,
    filename: `robo-my-data-${user.username}-${dateStamp}.json`,
  };
}

/**
 * Controlled self-service account deactivation (soft freeze):
 * - Verifies current password + explicit confirmation text ("DEACTIVATE")
 * - Blocks SUPER_ADMIN self-deactivation
 * - Sets AccountStatus.FROZEN + deactivatedAt (preserves Member.status & all historical records)
 * - Revokes all active sessions & clears session cookie
 */
export async function deactivateOwnAccount(
  actor: AuthSessionContext,
  input: { currentPassword: string; confirmation: string },
  meta: AccountRequestMeta,
): Promise<void> {
  if (input.confirmation.trim().toUpperCase() !== "DEACTIVATE") {
    throw new ValidationError('Type "DEACTIVATE" to confirm account deactivation.');
  }

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: { id: true, passwordHash: true, systemRole: true, status: true },
  });

  if (!user || !user.passwordHash || user.status !== AccountStatus.ACTIVE) {
    throw new AuthenticationError("Account session is not valid.");
  }

  if (user.systemRole === SystemRole.SUPER_ADMIN) {
    throw new ConflictError(
      "Super Admin accounts cannot self-deactivate. Contact another Super Admin.",
    );
  }

  const valid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!valid) {
    await recordAuditEvent({
      actorUserId: actor.userId,
      action: "ACCOUNT_SELF_DEACTIVATION_FAILED",
      targetType: "User",
      targetId: actor.userId,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
    throw new AuthenticationError("Current password is incorrect.");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      status: AccountStatus.FROZEN,
      deactivatedAt: new Date(),
    },
  });

  await revokeAllUserSessions(user.id);
  await clearSessionCookie();

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACCOUNT_SELF_DEACTIVATED",
    targetType: "User",
    targetId: actor.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}
