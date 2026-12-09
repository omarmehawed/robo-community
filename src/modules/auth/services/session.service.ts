import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { SystemRole } from "@/generated/prisma/client";
import { AuthenticationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import {
  resolveEffectivePermissions,
  type AuthPrincipal,
  type FunctionalRoleValue,
  type MembershipStatusValue,
  type OverrideEffectValue,
  type PermissionScopeValue,
  type SystemRoleValue,
} from "@/modules/rbac";
import { generateOpaqueToken, hashOpaqueToken } from "../crypto/password";

export const SESSION_POLICY = {
  STANDARD_TTL_MS: 24 * 60 * 60 * 1000, // 24 hours
  REMEMBER_ME_TTL_MS: 14 * 24 * 60 * 60 * 1000, // 14 days
  MAX_CONCURRENT_SESSIONS: 5,
} as const;

export const SESSION_COOKIE_NAME =
  process.env.NODE_ENV === "production" ? "__Host-robo_session" : "robo_session";

export interface AuthSessionContext extends AuthPrincipal {
  sessionId: string;
  rememberMe: boolean;
  expiresAt: Date;
  mustChangePassword?: boolean;
  telegramLinked?: boolean;
  avatarFileId?: string | null;
}

export interface SessionRequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

function buildCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, buildCookieOptions(expiresAt));
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}

/**
 * Creates a fresh PostgreSQL-backed opaque session, enforces the 5-session concurrent cap
 * by deterministically revoking the oldest active session(s), and sets the secure cookie.
 */
export async function createSession(
  userId: string,
  options: { rememberMe: boolean } & SessionRequestMeta,
): Promise<{ sessionId: string; expiresAt: Date }> {
  const now = new Date();
  const ttlMs = options.rememberMe
    ? SESSION_POLICY.REMEMBER_ME_TTL_MS
    : SESSION_POLICY.STANDARD_TTL_MS;
  const expiresAt = new Date(now.getTime() + ttlMs);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashOpaqueToken(rawToken);

  const created = await getPrismaClient().$transaction(async (tx) => {
    // Enforce max concurrent active sessions: revoke oldest active sessions if at/above cap
    const activeSessions = await tx.session.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "asc" },
      select: { id: true },
    });

    const excessCount = activeSessions.length - (SESSION_POLICY.MAX_CONCURRENT_SESSIONS - 1);
    if (excessCount > 0) {
      const idsToRevoke = activeSessions.slice(0, excessCount).map((s) => s.id);
      await tx.session.updateMany({
        where: { id: { in: idsToRevoke } },
        data: { revokedAt: now },
      });
    }

    return tx.session.create({
      data: {
        userId,
        tokenHash,
        rememberMe: options.rememberMe,
        expiresAt,
        ipAddress: options.ipAddress ?? null,
        userAgent: options.userAgent ? options.userAgent.slice(0, 512) : null,
        lastSeenAt: now,
      },
      select: { id: true, expiresAt: true },
    });
  });

  await setSessionCookie(rawToken, created.expiresAt);
  return { sessionId: created.id, expiresAt: created.expiresAt };
}

/**
 * Atomically rotates the current session token and revokes all other active sessions.
 * Used during authenticated Change Password so the current session stays valid safely.
 */
export async function rotateSessionAndRevokeOthers(
  currentSessionId: string,
  userId: string,
  rememberMe: boolean,
  meta: SessionRequestMeta,
): Promise<{ sessionId: string; expiresAt: Date }> {
  const now = new Date();
  const ttlMs = rememberMe ? SESSION_POLICY.REMEMBER_ME_TTL_MS : SESSION_POLICY.STANDARD_TTL_MS;
  const expiresAt = new Date(now.getTime() + ttlMs);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashOpaqueToken(rawToken);

  const rotated = await getPrismaClient().$transaction(async (tx) => {
    // Revoke every existing session (including the old token of the current session)
    await tx.session.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });

    // Mint a brand-new rotated session for the current browser
    return tx.session.create({
      data: {
        userId,
        tokenHash,
        rememberMe,
        expiresAt,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ? meta.userAgent.slice(0, 512) : null,
        lastSeenAt: now,
      },
      select: { id: true, expiresAt: true },
    });
  });

  void currentSessionId;
  await setSessionCookie(rawToken, rotated.expiresAt);
  return { sessionId: rotated.id, expiresAt: rotated.expiresAt };
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await getPrismaClient().session.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
}

export async function revokeSessionById(sessionId: string, userId: string): Promise<void> {
  await getPrismaClient().session.updateMany({
    where: {
      id: sessionId,
      userId,
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
}

/**
 * Hydrates a complete AuthPrincipal from PostgreSQL for any userId using the
 * centralized 3-layer RBAC engine (SystemRole + FunctionalRole + UserPermissionOverrides + MembershipStatus).
 */
export async function buildAuthPrincipalForUser(userId: string): Promise<AuthPrincipal | null> {
  const prisma = getPrismaClient();
  const [user, studentBaseGrants] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberProfile: {
          include: {
            committeeMemberships: {
              where: { endedAt: null },
              include: {
                committee: { select: { id: true, code: true, nameEn: true, nameAr: true } },
              },
              take: 1,
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              include: {
                functionalRole: {
                  include: {
                    permissions: {
                      include: {
                        permission: { select: { key: true, isActive: true } },
                      },
                    },
                  },
                },
              },
              take: 1,
            },
          },
        },
        permissionOverrides: {
          where: { revokedAt: null },
          include: {
            permission: { select: { key: true, isActive: true } },
          },
        },
      },
    }),
    prisma.systemRolePermission.findMany({
      where: { systemRole: SystemRole.STUDENT, permission: { isActive: true } },
      include: { permission: { select: { key: true } } },
    }),
  ]);

  if (
    !user ||
    user.status !== "ACTIVE" ||
    (user.systemRole !== SystemRole.SUPER_ADMIN && user.memberProfile?.status === "INACTIVE")
  ) {
    return null;
  }

  const member = user.memberProfile;
  const activeMembership = member?.committeeMemberships[0] ?? null;
  const activeFunctionalAssignment = member?.functionalRoleAssignments[0] ?? null;

  const systemRole = user.systemRole as SystemRoleValue;
  const functionalRole = (activeFunctionalAssignment?.roleKey ??
    null) as FunctionalRoleValue | null;
  const membershipStatus = (member?.status ?? null) as MembershipStatusValue | null;
  const activeCommitteeId = activeMembership?.committeeId ?? null;

  const resolved = resolveEffectivePermissions({
    accountStatus: user.status,
    systemRole,
    functionalRole,
    membershipStatus,
    activeCommitteeId,
    systemRoleGrants: studentBaseGrants.map((g) => ({
      permissionKey: g.permission.key,
      scope: g.scope as PermissionScopeValue,
    })),
    functionalRoleGrants: (activeFunctionalAssignment?.functionalRole.permissions ?? [])
      .filter((fp) => fp.permission.isActive)
      .map((fp) => ({
        permissionKey: fp.permission.key,
        scope: fp.scope as PermissionScopeValue,
      })),
    userOverrides: user.permissionOverrides
      .filter((ov) => ov.permission.isActive)
      .map((ov) => ({
        permissionKey: ov.permission.key,
        effect: ov.effect as OverrideEffectValue,
        scope: ov.scope as PermissionScopeValue,
        committeeId: ov.committeeId,
        revokedAt: ov.revokedAt,
      })),
  });

  return {
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    accountStatus: user.status,
    systemRole,
    functionalRole,
    membershipStatus,
    memberId: member?.id ?? null,
    activeCommitteeId,
    activeCommitteeCode: activeMembership?.committee.code ?? null,
    activeCommitteeNameEn: activeMembership?.committee.nameEn ?? null,
    activeCommitteeNameAr: activeMembership?.committee.nameAr ?? null,
    effectiveGrants: resolved.effectiveGrants,
    permissions: resolved.permissions,
  };
}

/**
 * Authoritative server-side session lookup & RBAC hydration (deduplicated per request via React cache).
 * Validates session existence, non-revocation, expiration, and ACTIVE user status.
 */
export const getCurrentAuthContext = cache(async (): Promise<AuthSessionContext | null> => {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 20) {
    return null;
  }

  const tokenHash = hashOpaqueToken(rawToken);
  const now = new Date();

  const session = await getPrismaClient().session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      userId: true,
      rememberMe: true,
      expiresAt: true,
      revokedAt: true,
      lastSeenAt: true,
      user: {
        select: {
          mustChangePassword: true,
          avatarFileId: true,
        },
      },
    },
  });

  if (!session || session.revokedAt !== null || session.expiresAt <= now) {
    return null;
  }

  const prisma = getPrismaClient();
  const [principal, activeTelegramLink] = await Promise.all([
    buildAuthPrincipalForUser(session.userId),
    prisma.telegramMemberLink.findFirst({
      where: { userId: session.userId, unlinkedAt: null },
      select: { id: true },
    }),
  ]);
  if (!principal) {
    return null;
  }

  // Opportunistically refresh Session.lastSeenAt at most once every 5 minutes to keep "Last Active" accurate without write amplification.
  if (now.getTime() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
    void prisma.session
      .update({
        where: { id: session.id },
        data: { lastSeenAt: now },
      })
      .catch(() => {});
  }

  return {
    sessionId: session.id,
    rememberMe: session.rememberMe,
    expiresAt: session.expiresAt,
    mustChangePassword: session.user.mustChangePassword,
    telegramLinked: Boolean(activeTelegramLink),
    avatarFileId: session.user.avatarFileId,
    ...principal,
  };
});

export async function requireAuth(): Promise<AuthSessionContext> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    throw new AuthenticationError("Authentication required.");
  }
  return ctx;
}

export async function logoutCurrentSession(): Promise<{ userId: string | null }> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  let userId: string | null = null;

  if (rawToken && rawToken.length >= 20) {
    const tokenHash = hashOpaqueToken(rawToken);
    const existing = await getPrismaClient().session.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, revokedAt: true },
    });

    if (existing && !existing.revokedAt) {
      userId = existing.userId;
      await getPrismaClient().session.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });
    }
  }

  await clearSessionCookie();
  return { userId };
}
