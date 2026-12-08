import "server-only";
import {
  AccountStatus,
  AuditResult,
  NotificationCategory,
  PasswordResetRequestStatus,
} from "@/generated/prisma/client";
import { AuthenticationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { parseUserAgentSummary } from "@/lib/user-agent";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, can, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";
import { dispatchSystemTelegramEvent } from "@/modules/telegram-server";
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  verifyPassword,
} from "../crypto/password";
import {
  activateAccountSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  type ActivateAccountInput,
  type ChangePasswordInput,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
} from "../schemas/auth.schema";
import {
  AUTH_RATE_LIMITS,
  checkRateLimit,
  clearRateLimit,
  consumeRateLimit,
} from "./rate-limit.service";
import {
  buildAuthPrincipalForUser,
  createSession,
  logoutCurrentSession,
  revokeAllUserSessions,
  rotateSessionAndRevokeOthers,
  type AuthSessionContext,
  type SessionRequestMeta,
} from "./session.service";

const ACTIVATION_TOKEN_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours
const PASSWORD_RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes (Q1 requirement)

export type AuthErrorCode =
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_INACTIVE"
  | "ACCOUNT_FROZEN"
  | "ACCOUNT_SUSPENDED"
  | "ACCOUNT_DISABLED"
  | "RATE_LIMITED"
  | "INVALID_OR_EXPIRED_TOKEN"
  | "INVALID_CURRENT_PASSWORD"
  | "VALIDATION_ERROR";

export type LoginResult =
  | { ok: true; userId: string; username: string; displayName: string; hasAdminAccess: boolean }
  | { ok: false; errorCode: AuthErrorCode; retryAfterSeconds?: number };

export type SimpleAuthResult =
  | { ok: true }
  | {
      ok: false;
      errorCode: AuthErrorCode;
      retryAfterSeconds?: number;
      fieldErrors?: Record<string, string[]>;
    };

/**
 * Authenticates a user by username + password with persistent rate limiting,
 * account-status enforcement, session fixation protection, and audit logging.
 */
export async function loginUser(
  rawInput: LoginInput,
  meta: SessionRequestMeta,
): Promise<LoginResult> {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, errorCode: "VALIDATION_ERROR" };
  }

  const { username, password, rememberMe } = parsed.data;
  const ipKey = `login:ip:${meta.ipAddress ?? "unknown"}`;
  const accountKey = `login:user:${username}`;

  const [ipCheck, accountCheck] = await Promise.all([
    checkRateLimit(ipKey),
    checkRateLimit(accountKey),
  ]);

  if (!ipCheck.allowed || !accountCheck.allowed) {
    const retryAfterSeconds = Math.max(ipCheck.retryAfterSeconds, accountCheck.retryAfterSeconds);
    await recordAuditEvent({
      action: "AUTH_LOGIN_RATE_LIMITED",
      targetType: "User",
      targetId: username,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { retryAfterSeconds },
    });
    return { ok: false, errorCode: "RATE_LIMITED", retryAfterSeconds };
  }

  const prisma = getPrismaClient();
  const isEmailIdentifier = username.includes("@");
  const user = await prisma.user.findUnique({
    where: isEmailIdentifier ? { email: username } : { username },
    select: {
      id: true,
      username: true,
      email: true,
      displayName: true,
      passwordHash: true,
      status: true,
      memberProfile: { select: { status: true } },
    },
  });

  if (!user || !user.passwordHash) {
    await Promise.all([
      consumeRateLimit(ipKey, AUTH_RATE_LIMITS.LOGIN_BY_IP),
      consumeRateLimit(accountKey, AUTH_RATE_LIMITS.LOGIN_BY_ACCOUNT),
    ]);

    await recordAuditEvent({
      actorUserId: user?.id ?? null,
      action: "AUTH_LOGIN_FAILED",
      targetType: "User",
      targetId: user?.id ?? username,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { reason: user ? "NO_PASSWORD_SET" : "UNKNOWN_USERNAME" },
    });

    if (
      user &&
      (user.status === AccountStatus.CREATED || user.status === AccountStatus.PENDING_ACTIVATION)
    ) {
      return { ok: false, errorCode: "ACCOUNT_INACTIVE" };
    }

    return { ok: false, errorCode: "INVALID_CREDENTIALS" };
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    await Promise.all([
      consumeRateLimit(ipKey, AUTH_RATE_LIMITS.LOGIN_BY_IP),
      consumeRateLimit(accountKey, AUTH_RATE_LIMITS.LOGIN_BY_ACCOUNT),
      prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: { increment: 1 } },
      }),
    ]);

    await recordAuditEvent({
      actorUserId: user.id,
      action: "AUTH_LOGIN_FAILED",
      targetType: "User",
      targetId: user.id,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { reason: "BAD_PASSWORD" },
    });

    return { ok: false, errorCode: "INVALID_CREDENTIALS" };
  }

  // Enforce AccountStatus after verifying credentials
  if (user.status === AccountStatus.CREATED || user.status === AccountStatus.PENDING_ACTIVATION) {
    await recordAuditEvent({
      actorUserId: user.id,
      action: "AUTH_LOGIN_BLOCKED_STATUS",
      targetType: "User",
      targetId: user.id,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { status: user.status },
    });
    return { ok: false, errorCode: "ACCOUNT_INACTIVE" };
  }

  if (user.status === AccountStatus.FROZEN || user.memberProfile?.status === "INACTIVE") {
    await recordAuditEvent({
      actorUserId: user.id,
      action: "AUTH_LOGIN_BLOCKED_STATUS",
      targetType: "User",
      targetId: user.id,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: {
        accountStatus: user.status,
        membershipStatus: user.memberProfile?.status ?? null,
      },
    });
    return { ok: false, errorCode: "ACCOUNT_FROZEN" };
  }

  if (user.status === AccountStatus.SUSPENDED) {
    await recordAuditEvent({
      actorUserId: user.id,
      action: "AUTH_LOGIN_BLOCKED_STATUS",
      targetType: "User",
      targetId: user.id,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { status: user.status },
    });
    return { ok: false, errorCode: "ACCOUNT_SUSPENDED" };
  }

  if (user.status === AccountStatus.DISABLED) {
    await recordAuditEvent({
      actorUserId: user.id,
      action: "AUTH_LOGIN_BLOCKED_STATUS",
      targetType: "User",
      targetId: user.id,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { status: user.status },
    });
    return { ok: false, errorCode: "ACCOUNT_DISABLED" };
  }

  // Session fixation protection: invalidate any pre-existing session cookie first
  await logoutCurrentSession();

  await Promise.all([
    clearRateLimit(accountKey),
    prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    }),
  ]);

  const session = await createSession(user.id, {
    rememberMe,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  await recordAuditEvent({
    actorUserId: user.id,
    action: "AUTH_LOGIN_SUCCESS",
    targetType: "Session",
    targetId: session.sessionId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { rememberMe },
  });

  const parsedLoginUa = parseUserAgentSummary(meta.userAgent);
  await dispatchSystemTelegramEvent({
    templateKey: "AUTH_LOGIN_SUCCESS",
    eventKey: "auth.login.succeeded",
    category: "AUTHENTICATION",
    notificationCategory: NotificationCategory.ACCOUNT_SECURITY,
    recipientUserIds: [user.id],
    affectedUserId: user.id,
    actorUserId: user.id,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    recordSecurityEvent: true,
    variables: {
      user_name: user.displayName,
      login_method: isEmailIdentifier ? "Email & Password" : "Username & Password",
      ip_address: meta.ipAddress ?? "غير متاح",
      device_name: parsedLoginUa.os ?? "غير متاح",
      browser_name: parsedLoginUa.browser ?? "غير متاح",
      timestamp: new Date().toISOString(),
    },
  });

  const principal = await buildAuthPrincipalForUser(user.id);
  const hasAdminAccess = principal ? can(principal, PERMISSIONS.ADMIN_DASHBOARD_VIEW) : false;

  return {
    ok: true,
    userId: user.id,
    username: user.username,
    displayName: user.displayName,
    hasAdminAccess,
  };
}

/**
 * Authorized administrative action: issues a single-use 48-hour activation token
 * for an account in CREATED or PENDING_ACTIVATION state.
 * Raw token is returned ONCE to the caller and never stored or logged.
 */
export async function issueAccountActivationToken(
  actor: AuthPrincipal,
  targetUserId: string,
  meta: SessionRequestMeta,
): Promise<{ rawToken: string; expiresAt: Date }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!user) {
    throw new NotFoundError("Target user not found.");
  }

  if (user.status !== AccountStatus.CREATED && user.status !== AccountStatus.PENDING_ACTIVATION) {
    throw new ConflictError("Account is not eligible for activation.");
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + ACTIVATION_TOKEN_TTL_MS);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashOpaqueToken(rawToken);

  await prisma.$transaction(async (tx) => {
    await tx.accountActivationToken.updateMany({
      where: { userId: user.id, usedAt: null, revokedAt: null },
      data: { revokedAt: now },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { status: AccountStatus.PENDING_ACTIVATION },
    });

    await tx.accountActivationToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
        createdById: actor.userId,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "AUTH_ACTIVATION_TOKEN_ISSUED",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { expiresAt: expiresAt.toISOString() },
  });

  return { rawToken, expiresAt };
}

/**
 * Completes account activation using a single-use hashed token and sets initial password.
 */
export async function activateAccountWithToken(
  rawInput: ActivateAccountInput,
  meta: SessionRequestMeta,
): Promise<SimpleAuthResult> {
  const ipKey = `activate:ip:${meta.ipAddress ?? "unknown"}`;
  const rl = await consumeRateLimit(ipKey, AUTH_RATE_LIMITS.TOKEN_ACTION_BY_IP);
  if (!rl.allowed) {
    return { ok: false, errorCode: "RATE_LIMITED", retryAfterSeconds: rl.retryAfterSeconds };
  }

  const parsed = activateAccountSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: "VALIDATION_ERROR",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const prisma = getPrismaClient();
  const now = new Date();
  const tokenHash = hashOpaqueToken(parsed.data.token);
  const tokenRecord = await prisma.accountActivationToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !tokenRecord ||
    tokenRecord.usedAt !== null ||
    tokenRecord.revokedAt !== null ||
    tokenRecord.expiresAt <= now ||
    (tokenRecord.user.status !== AccountStatus.PENDING_ACTIVATION &&
      tokenRecord.user.status !== AccountStatus.CREATED)
  ) {
    await recordAuditEvent({
      actorUserId: tokenRecord?.userId ?? null,
      action: "AUTH_ACTIVATION_FAILED",
      targetType: "AccountActivationToken",
      targetId: tokenRecord?.id ?? null,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
    return { ok: false, errorCode: "INVALID_OR_EXPIRED_TOKEN" };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction(async (tx) => {
    const updated = await tx.accountActivationToken.updateMany({
      where: {
        id: tokenRecord.id,
        usedAt: null,
        revokedAt: null,
      },
      data: { usedAt: now },
    });

    if (updated.count !== 1) {
      throw new ConflictError("Activation token has already been used.");
    }

    await tx.user.update({
      where: { id: tokenRecord.userId },
      data: {
        passwordHash,
        status: AccountStatus.ACTIVE,
        passwordChangedAt: now,
        mustChangePassword: false,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: tokenRecord.userId,
    action: "AUTH_ACCOUNT_ACTIVATED",
    targetType: "User",
    targetId: tokenRecord.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return { ok: true };
}

/**
 * Step 1 of Admin-Assisted Password Recovery (Q1):
 * Rate-limited, non-enumerating request creation. Never reveals whether username exists.
 */
export async function requestPasswordReset(
  rawInput: ForgotPasswordInput,
  meta: SessionRequestMeta,
): Promise<SimpleAuthResult> {
  const ipKey = `recovery:ip:${meta.ipAddress ?? "unknown"}`;
  const rl = await consumeRateLimit(ipKey, AUTH_RATE_LIMITS.RECOVERY_BY_IP);
  if (!rl.allowed) {
    return { ok: false, errorCode: "RATE_LIMITED", retryAfterSeconds: rl.retryAfterSeconds };
  }

  const parsed = forgotPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: "VALIDATION_ERROR",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const prisma = getPrismaClient();
  const isEmailIdentifier = parsed.data.username.includes("@");
  const user = await prisma.user.findUnique({
    where: isEmailIdentifier ? { email: parsed.data.username } : { username: parsed.data.username },
    select: { id: true, status: true },
  });

  if (user && user.status === AccountStatus.ACTIVE) {
    const existingPending = await prisma.passwordResetRequest.findFirst({
      where: {
        userId: user.id,
        status: PasswordResetRequestStatus.PENDING,
      },
      select: { id: true },
    });

    const request =
      existingPending ??
      (await prisma.passwordResetRequest.create({
        data: {
          userId: user.id,
          status: PasswordResetRequestStatus.PENDING,
          requestedIp: meta.ipAddress ?? null,
        },
        select: { id: true },
      }));

    await recordAuditEvent({
      actorUserId: user.id,
      action: "AUTH_RECOVERY_REQUESTED",
      targetType: "PasswordResetRequest",
      targetId: request.id,
      result: AuditResult.SUCCESS,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
  } else {
    await recordAuditEvent({
      action: "AUTH_RECOVERY_REQUESTED",
      targetType: "User",
      targetId: null,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { reason: "NON_ELIGIBLE_OR_UNKNOWN" },
    });
  }

  // Always return ok: true to prevent username enumeration
  return { ok: true };
}

/**
 * Step 3 of Admin-Assisted Password Recovery (Q1):
 * Explicitly authorized admin approves a recovery request and issues a single-use 30-min token.
 * Revokes any prior active tokens for that request/user; DB partial unique index also prevents duplicates.
 * Raw token is returned ONCE for manual delivery and never persisted or logged.
 */
export async function approvePasswordResetRequest(
  actor: AuthPrincipal,
  requestId: string,
  meta: SessionRequestMeta,
): Promise<{ rawToken: string; expiresAt: Date }> {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);

  const prisma = getPrismaClient();
  const request = await prisma.passwordResetRequest.findUnique({
    where: { id: requestId },
    include: { user: true },
  });

  if (!request) {
    throw new NotFoundError("Password reset request not found.");
  }

  if (request.user.status !== AccountStatus.ACTIVE) {
    throw new ConflictError("Only active accounts may complete password recovery.");
  }

  if (
    request.status !== PasswordResetRequestStatus.PENDING &&
    request.status !== PasswordResetRequestStatus.APPROVED
  ) {
    throw new ConflictError("This password reset request can no longer be approved.");
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_TOKEN_TTL_MS);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashOpaqueToken(rawToken);

  await prisma.$transaction(async (tx) => {
    // Revoke any prior active tokens for this request or user
    await tx.passwordResetToken.updateMany({
      where: {
        OR: [{ requestId: request.id }, { userId: request.userId }],
        usedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: now },
    });

    await tx.passwordResetRequest.update({
      where: { id: request.id },
      data: {
        status: PasswordResetRequestStatus.APPROVED,
        reviewedById: actor.userId,
        reviewedAt: now,
      },
    });

    await tx.passwordResetToken.create({
      data: {
        userId: request.userId,
        requestId: request.id,
        tokenHash,
        expiresAt,
        createdById: actor.userId,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "AUTH_RECOVERY_LINK_ISSUED",
    targetType: "PasswordResetRequest",
    targetId: request.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { targetUserId: request.userId, expiresAt: expiresAt.toISOString() },
  });

  return { rawToken, expiresAt };
}

/**
 * Step 9–10 of Admin-Assisted Password Recovery (Q1):
 * Validates single-use 30-min token hash, updates password, invalidates token immediately,
 * and revokes ALL active sessions for the user.
 */
export async function completePasswordReset(
  rawInput: ResetPasswordInput,
  meta: SessionRequestMeta,
): Promise<SimpleAuthResult> {
  const ipKey = `reset:ip:${meta.ipAddress ?? "unknown"}`;
  const rl = await consumeRateLimit(ipKey, AUTH_RATE_LIMITS.TOKEN_ACTION_BY_IP);
  if (!rl.allowed) {
    return { ok: false, errorCode: "RATE_LIMITED", retryAfterSeconds: rl.retryAfterSeconds };
  }

  const parsed = resetPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: "VALIDATION_ERROR",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const prisma = getPrismaClient();
  const now = new Date();
  const tokenHash = hashOpaqueToken(parsed.data.token);
  const tokenRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (
    !tokenRecord ||
    tokenRecord.usedAt !== null ||
    tokenRecord.revokedAt !== null ||
    tokenRecord.expiresAt <= now ||
    tokenRecord.user.status !== AccountStatus.ACTIVE
  ) {
    await recordAuditEvent({
      actorUserId: tokenRecord?.userId ?? null,
      action: "AUTH_PASSWORD_RESET_FAILED",
      targetType: "PasswordResetToken",
      targetId: tokenRecord?.id ?? null,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
    return { ok: false, errorCode: "INVALID_OR_EXPIRED_TOKEN" };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction(async (tx) => {
    const consumed = await tx.passwordResetToken.updateMany({
      where: {
        id: tokenRecord.id,
        usedAt: null,
        revokedAt: null,
      },
      data: { usedAt: now },
    });

    if (consumed.count !== 1) {
      throw new ConflictError("Reset token has already been used.");
    }

    await tx.passwordResetRequest.update({
      where: { id: tokenRecord.requestId },
      data: { status: PasswordResetRequestStatus.COMPLETED },
    });

    await tx.user.update({
      where: { id: tokenRecord.userId },
      data: {
        passwordHash,
        passwordChangedAt: now,
        mustChangePassword: false,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  });

  // Revoke ALL existing sessions after successful password reset (Q1 & Q3 requirement)
  await revokeAllUserSessions(tokenRecord.userId);

  await recordAuditEvent({
    actorUserId: tokenRecord.userId,
    action: "AUTH_PASSWORD_RESET_COMPLETED",
    targetType: "User",
    targetId: tokenRecord.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return { ok: true };
}

/**
 * Authenticated Change Password (Q3):
 * Verifies current password, updates hash, revokes all OTHER sessions,
 * rotates current session token securely, and records audit event.
 */
export async function changeUserPassword(
  authCtx: AuthSessionContext,
  rawInput: ChangePasswordInput,
  meta: SessionRequestMeta,
): Promise<SimpleAuthResult> {
  const parsed = changePasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      errorCode: "VALIDATION_ERROR",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({
    where: { id: authCtx.userId },
    select: { id: true, passwordHash: true, status: true },
  });

  if (!user || !user.passwordHash || user.status !== AccountStatus.ACTIVE) {
    throw new AuthenticationError("Session is no longer valid.");
  }

  const validCurrent = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!validCurrent) {
    await recordAuditEvent({
      actorUserId: authCtx.userId,
      action: "AUTH_PASSWORD_CHANGE_FAILED",
      targetType: "User",
      targetId: authCtx.userId,
      result: AuditResult.FAILURE,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
    return { ok: false, errorCode: "INVALID_CURRENT_PASSWORD" };
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({
    where: { id: authCtx.userId },
    data: {
      passwordHash: nextHash,
      passwordChangedAt: new Date(),
      mustChangePassword: false,
    },
  });

  // Revoke all other sessions and rotate current session token atomically
  await rotateSessionAndRevokeOthers(authCtx.sessionId, authCtx.userId, authCtx.rememberMe, meta);

  await recordAuditEvent({
    actorUserId: authCtx.userId,
    action: "AUTH_PASSWORD_CHANGED",
    targetType: "User",
    targetId: authCtx.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  const parsedPwdUa = parseUserAgentSummary(meta.userAgent);
  await dispatchSystemTelegramEvent({
    templateKey: "SECURITY_PASSWORD_CHANGED",
    eventKey: "security.password.changed",
    category: "SECURITY",
    notificationCategory: NotificationCategory.ACCOUNT_SECURITY,
    recipientUserIds: [authCtx.userId],
    affectedUserId: authCtx.userId,
    actorUserId: authCtx.userId,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    recordSecurityEvent: true,
    variables: {
      user_name: authCtx.displayName,
      timestamp: new Date().toISOString(),
      ip_address: meta.ipAddress ?? "غير متاح",
      device_name: parsedPwdUa.summary ?? "غير متاح",
    },
  });

  return { ok: true };
}

export function validateBootstrapPassword(password: string): void {
  const res = changePasswordSchema.shape.newPassword.safeParse(password);
  if (!res.success) {
    throw new ValidationError(res.error.issues[0]?.message ?? "Password does not meet policy.");
  }
}
