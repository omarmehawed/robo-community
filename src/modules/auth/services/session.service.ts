import "server-only";
import { cookies } from "next/headers";
import { AuthenticationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { type AuthPrincipal } from "@/modules/rbac";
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
 * Authoritative server-side session lookup & RBAC hydration.
 * Validates session existence, non-revocation, expiration, and ACTIVE user status.
 */
export async function getCurrentAuthContext(): Promise<AuthSessionContext | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken || rawToken.length < 20) {
    return null;
  }

  const tokenHash = hashOpaqueToken(rawToken);
  const now = new Date();

  const session = await getPrismaClient().session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: {
                      permission: {
                        select: { key: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session || session.revokedAt !== null || session.expiresAt <= now) {
    return null;
  }

  if (session.user.status !== "ACTIVE") {
    return null;
  }

  const roles = session.user.userRoles.map((ur) => ur.role.key);
  const permissionSet = new Set<string>();
  for (const ur of session.user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permissionSet.add(rp.permission.key);
    }
  }

  return {
    sessionId: session.id,
    rememberMe: session.rememberMe,
    expiresAt: session.expiresAt,
    userId: session.user.id,
    username: session.user.username,
    displayName: session.user.displayName,
    roles,
    permissions: Array.from(permissionSet),
  };
}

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
