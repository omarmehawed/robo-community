import "server-only";
import {
  createHash,
  createHmac,
  createPublicKey,
  randomBytes,
  randomUUID,
  timingSafeEqual,
  verify as cryptoVerify,
  type JsonWebKey as CryptoJsonWebKey,
} from "node:crypto";
import { AccountStatus, AuditResult, NotificationCategory } from "@/generated/prisma/client";
import { logger } from "@/lib/logging";
import { getPrismaClient } from "@/lib/prisma";
import { parseUserAgentSummary } from "@/lib/user-agent";
import { recordAuditEvent } from "@/modules/audit";
import { can, PERMISSIONS } from "@/modules/rbac";
import {
  dispatchSystemTelegramEvent,
  getActiveTelegramBotRuntimeConfig,
} from "@/modules/telegram-server";
import {
  buildAuthPrincipalForUser,
  createSession,
  type SessionRequestMeta,
} from "./session.service";

const TELEGRAM_OIDC_ISSUER = "https://oauth.telegram.org";
const TELEGRAM_OIDC_AUTH_URL = "https://oauth.telegram.org/auth";
const TELEGRAM_OIDC_TOKEN_URL = "https://oauth.telegram.org/token";
const TELEGRAM_OIDC_JWKS_URL = "https://oauth.telegram.org/.well-known/jwks.json";
const STATE_TTL_MS = 5 * 60 * 1000;

export function buildPkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

const TELEGRAM_OIDC_CALLBACK_PATH = "/api/auth/telegram/callback";

export function resolveTelegramOidcRedirectUri():
  { ok: true; redirectUri: string } | { ok: false; errorCode: "APP_URL_UNCONFIGURED" } {
  const rawBase = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim() || "";
  if (!rawBase) {
    return { ok: false, errorCode: "APP_URL_UNCONFIGURED" };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawBase);
  } catch {
    return { ok: false, errorCode: "APP_URL_UNCONFIGURED" };
  }

  if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !parsed.host) {
    return { ok: false, errorCode: "APP_URL_UNCONFIGURED" };
  }

  const normalizedPath = parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, "");
  const normalizedBase = `${parsed.origin}${normalizedPath}`.replace(/\/+$/, "");
  return { ok: true, redirectUri: `${normalizedBase}${TELEGRAM_OIDC_CALLBACK_PATH}` };
}

async function getTelegramOidcConfig(): Promise<
  | { ok: true; clientId: string; clientSecret: string; redirectUri: string }
  | { ok: false; errorCode: "TELEGRAM_OIDC_UNCONFIGURED" | "APP_URL_UNCONFIGURED" }
> {
  const clientId = process.env.TELEGRAM_OIDC_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.TELEGRAM_OIDC_CLIENT_SECRET?.trim() || "";
  if (!clientId || !clientSecret) {
    return { ok: false, errorCode: "TELEGRAM_OIDC_UNCONFIGURED" };
  }

  const resolved = resolveTelegramOidcRedirectUri();
  if (!resolved.ok) {
    return resolved;
  }

  return { ok: true, clientId, clientSecret, redirectUri: resolved.redirectUri };
}

export async function startTelegramOidcLogin(
  locale: "en" | "ar",
  nextPath?: string | null,
): Promise<{ ok: true; authorizeUrl: string } | { ok: false; errorCode: string }> {
  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath.slice(0, 250)
      : `/${locale}/workspace`;

  const cfg = await getTelegramOidcConfig();
  if (!cfg.ok) {
    return { ok: false, errorCode: cfg.errorCode };
  }

  const state = randomBytes(32).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");
  const codeVerifier = randomBytes(48).toString("base64url");
  const codeChallenge = buildPkceChallenge(codeVerifier);

  await getPrismaClient().telegramOidcState.create({
    data: {
      state,
      nonce,
      codeVerifier,
      locale,
      nextPath: safeNext,
      expiresAt: new Date(Date.now() + STATE_TTL_MS),
    },
  });

  const url = new URL(TELEGRAM_OIDC_AUTH_URL);
  url.searchParams.set("client_id", cfg.clientId);
  url.searchParams.set("redirect_uri", cfg.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid profile");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  return { ok: true, authorizeUrl: url.toString() };
}

interface JwkKey {
  kid?: string;
  kty: string;
  alg?: string;
  n?: string;
  e?: string;
  crv?: string;
  x?: string;
  y?: string;
}

async function verifyTelegramIdToken(
  idToken: string,
  expectedAud: string,
  expectedNonce: string,
): Promise<{ sub: string; telegramId: string | null } | null> {
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts as [string, string, string];

  let header: { alg?: string; kid?: string };
  let payload: {
    iss?: string;
    aud?: string | string[];
    exp?: number;
    nonce?: string;
    sub?: string | number;
    id?: string | number;
  };
  try {
    header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8")) as {
      alg?: string;
      kid?: string;
    };
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      iss?: string;
      aud?: string | string[];
      exp?: number;
      nonce?: string;
      sub?: string | number;
      id?: string | number;
    };
  } catch {
    return null;
  }

  // Validate issuer, audience, expiration, and nonce strictly
  if (payload.iss !== TELEGRAM_OIDC_ISSUER) return null;
  const audMatches = Array.isArray(payload.aud)
    ? payload.aud.includes(expectedAud)
    : payload.aud === expectedAud;
  if (!audMatches) return null;
  if (!payload.exp || payload.exp * 1000 <= Date.now()) return null;
  if (payload.nonce !== expectedNonce) return null;

  const sub = payload.sub !== undefined && payload.sub !== null ? String(payload.sub).trim() : "";
  if (!sub || !/^[a-zA-Z0-9._-]{1,128}$/.test(sub)) return null;

  const telegramId =
    payload.id !== undefined && payload.id !== null && /^\d+$/.test(String(payload.id).trim())
      ? String(payload.id).trim()
      : null;

  // Fetch official Telegram JWKS and verify cryptographic signature
  const jwksRes = await fetch(TELEGRAM_OIDC_JWKS_URL, {
    method: "GET",
    signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  if (!jwksRes || !jwksRes.ok) return null;

  const jwks = (await jwksRes.json().catch(() => null)) as { keys?: JwkKey[] } | null;
  const key = jwks?.keys?.find((k) => !header.kid || k.kid === header.kid) ?? jwks?.keys?.[0];
  if (!key) return null;

  try {
    const publicKey = createPublicKey({
      key: key as unknown as CryptoJsonWebKey,
      format: "jwk",
    });
    const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, "utf8");
    const signature = Buffer.from(sigB64, "base64url");
    const alg = header.alg === "RS256" ? "RSA-SHA256" : "sha256";
    const valid = cryptoVerify(alg, signingInput, publicKey, signature);
    if (!valid) return null;
  } catch {
    return null;
  }

  return { sub, telegramId };
}

export type TelegramOidcStage =
  | "oidc_callback_received"
  | "state_validated"
  | "token_exchange_completed"
  | "id_token_validated"
  | "telegram_account_matched"
  | "robo_account_validated"
  | "session_created"
  | "dashboard_resolved"
  | "final_redirect";

function getSafeOidcErrorInfo(error: unknown): {
  errorType: string;
  errorCode: string;
  safeMessage: string;
} {
  if (error instanceof Error) {
    const maybeCode = (error as unknown as { code?: unknown }).code;
    const code = typeof maybeCode === "string" ? maybeCode : error.name || "UNKNOWN_ERROR";
    return {
      errorType: error.name || "Error",
      errorCode: code.slice(0, 64),
      safeMessage: error.message.slice(0, 160),
    };
  }
  return {
    errorType: "UnknownError",
    errorCode: "UNKNOWN_ERROR",
    safeMessage: "Unexpected error during Telegram OIDC callback.",
  };
}

export async function completeTelegramOidcCallback(
  code: string,
  state: string,
  meta: SessionRequestMeta,
  correlationId?: string,
): Promise<
  { ok: true; redirectTo: string } | { ok: false; locale: "en" | "ar"; errorCode: string }
> {
  const cid = correlationId ?? randomUUID();
  let stage: TelegramOidcStage = "oidc_callback_received";
  let locale: "en" | "ar" = "en";

  logger.info("Telegram OIDC stage", { correlationId: cid, stage });

  try {
    const cfg = await getTelegramOidcConfig();
    if (!cfg.ok) {
      logger.error("Telegram OIDC configuration error", {
        correlationId: cid,
        stage,
        errorCode: cfg.errorCode,
      });
      return { ok: false, locale: "en", errorCode: cfg.errorCode };
    }

    const prisma = getPrismaClient();
    const now = new Date();
    const stored = await prisma.telegramOidcState.findUnique({ where: { state } });
    locale = stored?.locale === "ar" ? "ar" : "en";

    if (!stored || stored.usedAt !== null || stored.expiresAt <= now) {
      logger.info("Telegram OIDC state invalid or expired", {
        correlationId: cid,
        stage,
        found: Boolean(stored),
        alreadyUsed: Boolean(stored?.usedAt),
      });
      return { ok: false, locale, errorCode: "TELEGRAM_OIDC_INVALID_STATE" };
    }

    // Atomic one-time consume prevents replay attacks
    const consumed = await prisma.telegramOidcState.updateMany({
      where: { id: stored.id, usedAt: null },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) {
      logger.info("Telegram OIDC state replayed", { correlationId: cid, stage });
      return { ok: false, locale, errorCode: "TELEGRAM_OIDC_REPLAYED" };
    }

    stage = "state_validated";
    logger.info("Telegram OIDC stage", { correlationId: cid, stage });

    const tokenBody = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: cfg.redirectUri,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      code_verifier: stored.codeVerifier,
    });

    const tokenRes = await fetch(TELEGRAM_OIDC_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenBody.toString(),
      signal: AbortSignal.timeout(10_000),
    }).catch(() => null);

    if (!tokenRes || !tokenRes.ok) {
      logger.error("Telegram OIDC token exchange failed", {
        correlationId: cid,
        stage,
        httpStatus: tokenRes?.status ?? null,
      });
      return { ok: false, locale, errorCode: "TELEGRAM_OIDC_TOKEN_EXCHANGE_FAILED" };
    }

    const tokenData = (await tokenRes.json().catch(() => null)) as { id_token?: string } | null;
    if (!tokenData?.id_token) {
      logger.error("Telegram OIDC token response missing id_token", {
        correlationId: cid,
        stage,
      });
      return { ok: false, locale, errorCode: "TELEGRAM_OIDC_INVALID_TOKEN" };
    }

    stage = "token_exchange_completed";
    logger.info("Telegram OIDC stage", { correlationId: cid, stage });

    const verified = await verifyTelegramIdToken(tokenData.id_token, cfg.clientId, stored.nonce);
    if (!verified) {
      logger.error("Telegram OIDC id_token validation failed", {
        correlationId: cid,
        stage,
      });
      return { ok: false, locale, errorCode: "TELEGRAM_OIDC_SIGNATURE_INVALID" };
    }

    stage = "id_token_validated";
    logger.info("Telegram OIDC stage", { correlationId: cid, stage });

    // Strictly match ONLY an existing verified active TelegramMemberLink (never auto-create or auto-link!).
    // Check by OIDC `sub` first, then by Telegram numeric `id` claim (if provided by `profile` scope),
    // preserving exact String representations without BigInt/Number overflow.
    let link = await prisma.telegramMemberLink.findUnique({
      where: { telegramOidcSub: verified.sub },
    });

    if (!link && verified.telegramId) {
      link = await prisma.telegramMemberLink.findUnique({
        where: { telegramUserId: verified.telegramId },
      });
    }

    if (!link || link.unlinkedAt !== null) {
      await recordAuditEvent({
        action: "AUTH_TELEGRAM_LOGIN_UNLINKED",
        targetType: "TelegramOidc",
        targetId: null,
        result: AuditResult.DENIED,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
      });
      logger.info("Telegram OIDC account not linked", { correlationId: cid, stage });
      return { ok: false, locale, errorCode: "TELEGRAM_NOT_LINKED" };
    }

    if (link.telegramOidcSub !== verified.sub) {
      await prisma.telegramMemberLink.update({
        where: { id: link.id },
        data: { telegramOidcSub: verified.sub },
      });
    }

    stage = "telegram_account_matched";
    logger.info("Telegram OIDC stage", { correlationId: cid, stage, userId: link.userId });

    return await finalizeTelegramLoginForUser(
      link.userId,
      stored.nextPath,
      locale,
      meta,
      cid,
      (nextStage) => {
        stage = nextStage;
      },
    );
  } catch (error) {
    const safeError = getSafeOidcErrorInfo(error);
    logger.error("Telegram OIDC callback failed unexpectedly", {
      correlationId: cid,
      stage,
      ...safeError,
    });
    return { ok: false, locale, errorCode: "TELEGRAM_OIDC_FAILED" };
  }
}

async function finalizeTelegramLoginForUser(
  userId: string,
  storedNextPath: string | null,
  locale: "en" | "ar",
  meta: SessionRequestMeta,
  correlationId?: string,
  onStage?: (stage: TelegramOidcStage) => void,
): Promise<
  { ok: true; redirectTo: string } | { ok: false; locale: "en" | "ar"; errorCode: string }
> {
  const prisma = getPrismaClient();
  const now = new Date();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, displayName: true, username: true, status: true },
  });
  if (!user || user.status !== AccountStatus.ACTIVE) {
    return { ok: false, locale, errorCode: "ACCOUNT_INACTIVE" };
  }

  // Validate ROBO principal & RBAC eligibility BEFORE creating any session
  const principal = await buildAuthPrincipalForUser(user.id);
  if (!principal) {
    return { ok: false, locale, errorCode: "ACCOUNT_INACTIVE" };
  }

  onStage?.("robo_account_validated");
  if (correlationId) {
    logger.info("Telegram OIDC stage", {
      correlationId,
      stage: "robo_account_validated",
      userId: user.id,
    });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: now, failedLoginAttempts: 0, lockedUntil: null },
  });

  await createSession(user.id, { rememberMe: false, ...meta });
  onStage?.("session_created");
  if (correlationId) {
    logger.info("Telegram OIDC stage", {
      correlationId,
      stage: "session_created",
      userId: user.id,
    });
  }

  const hasAdminAccess = can(principal, PERMISSIONS.ADMIN_DASHBOARD_VIEW);
  const redirectTo =
    storedNextPath && storedNextPath !== `/${locale}/workspace`
      ? storedNextPath
      : hasAdminAccess
        ? `/${locale}/admin`
        : `/${locale}/workspace`;

  onStage?.("dashboard_resolved");
  if (correlationId) {
    logger.info("Telegram OIDC stage", {
      correlationId,
      stage: "dashboard_resolved",
      userId: user.id,
      redirectTo,
    });
  }

  await recordAuditEvent({
    actorUserId: user.id,
    action: "AUTH_TELEGRAM_LOGIN_SUCCESS",
    targetType: "User",
    targetId: user.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  const parsedUa = parseUserAgentSummary(meta.userAgent);
  await dispatchSystemTelegramEvent({
    templateKey: "AUTH_TELEGRAM_LOGIN_SUCCESS",
    eventKey: "auth.telegram_login.succeeded",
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
      ip_address: meta.ipAddress ?? "غير متاح",
      device_name: parsedUa.os ?? parsedUa.summary ?? "غير متاح",
      timestamp: now.toISOString(),
    },
  });

  return { ok: true, redirectTo };
}

export interface TelegramWidgetAuthPayload {
  id: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number | string;
  hash: string;
}

export function verifyTelegramWidgetHash(
  payload: Record<string, unknown>,
  botToken: string,
): boolean {
  const rawHash = typeof payload.hash === "string" ? payload.hash.trim() : "";
  if (!/^[a-f0-9]{64}$/i.test(rawHash)) {
    return false;
  }

  const entries: string[] = [];
  for (const [key, value] of Object.entries(payload)) {
    if (key === "hash" || value === undefined || value === null || value === "") continue;
    entries.push(`${key}=${String(value)}`);
  }
  entries.sort();
  const dataCheckString = entries.join("\n");

  const secretKey = createHash("sha256").update(botToken).digest();
  const expectedHex = createHmac("sha256", secretKey).update(dataCheckString).digest("hex");

  const actualBuf = Buffer.from(rawHash.toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export async function verifyTelegramWidgetPayloadAndLogin(
  rawPayload: Record<string, unknown>,
  locale: "en" | "ar",
  nextPath: string | null | undefined,
  meta: SessionRequestMeta,
): Promise<{ ok: true; redirectTo: string } | { ok: false; errorCode: string }> {
  const runtime = await getActiveTelegramBotRuntimeConfig({ requireEnabled: false });
  if (!runtime?.botToken) {
    return { ok: false, errorCode: "TELEGRAM_OIDC_UNCONFIGURED" };
  }

  if (!verifyTelegramWidgetHash(rawPayload, runtime.botToken)) {
    return { ok: false, errorCode: "TELEGRAM_OIDC_SIGNATURE_INVALID" };
  }

  const authDateSec = Number(rawPayload.auth_date);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDateSec) || Math.abs(nowSec - authDateSec) > 300) {
    return { ok: false, errorCode: "TELEGRAM_OIDC_INVALID_STATE" };
  }

  const rawId = String(rawPayload.id ?? "").trim();
  if (!/^\d+$/.test(rawId)) {
    return { ok: false, errorCode: "TELEGRAM_OIDC_INVALID_TOKEN" };
  }

  const prisma = getPrismaClient();
  const link = await prisma.telegramMemberLink.findUnique({
    where: { telegramUserId: rawId },
  });

  if (!link || link.unlinkedAt !== null) {
    await recordAuditEvent({
      action: "AUTH_TELEGRAM_LOGIN_UNLINKED",
      targetType: "TelegramWidgetAuth",
      targetId: null,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
    return { ok: false, errorCode: "TELEGRAM_NOT_LINKED" };
  }

  const safeNext =
    nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath.slice(0, 250)
      : null;

  const finalized = await finalizeTelegramLoginForUser(link.userId, safeNext, locale, meta);
  if (!finalized.ok) {
    return { ok: false, errorCode: finalized.errorCode };
  }
  return { ok: true, redirectTo: finalized.redirectTo };
}

export async function pollTelegramBotLogin(
  pollToken: string,
  meta: SessionRequestMeta,
): Promise<
  | { status: "pending" }
  | { status: "authenticated"; redirectTo: string }
  | { status: "error"; errorCode: string }
> {
  const cleanToken = pollToken.trim();
  if (!cleanToken) {
    return { status: "error", errorCode: "TELEGRAM_OIDC_INVALID_STATE" };
  }

  const prisma = getPrismaClient();
  const row = await prisma.telegramOidcState.findFirst({
    where: {
      nonce: cleanToken,
      state: { startsWith: "LOGIN-" },
    },
  });

  const now = new Date();
  if (!row || row.usedAt !== null || row.expiresAt <= now) {
    return { status: "error", errorCode: "TELEGRAM_OIDC_INVALID_STATE" };
  }

  if (row.codeVerifier === "PENDING") {
    return { status: "pending" };
  }

  const consumed = await prisma.telegramOidcState.updateMany({
    where: { id: row.id, usedAt: null },
    data: { usedAt: now },
  });
  if (consumed.count !== 1) {
    return { status: "error", errorCode: "TELEGRAM_OIDC_REPLAYED" };
  }

  if (row.codeVerifier === "NOT_LINKED") {
    await recordAuditEvent({
      action: "AUTH_TELEGRAM_LOGIN_UNLINKED",
      targetType: "TelegramBotLogin",
      targetId: null,
      result: AuditResult.DENIED,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
    return { status: "error", errorCode: "TELEGRAM_NOT_LINKED" };
  }

  if (row.codeVerifier === "INACTIVE") {
    return { status: "error", errorCode: "ACCOUNT_INACTIVE" };
  }

  if (row.codeVerifier.startsWith("OK:")) {
    const userId = row.codeVerifier.slice(3);
    const locale: "en" | "ar" = row.locale === "ar" ? "ar" : "en";
    const finalized = await finalizeTelegramLoginForUser(userId, row.nextPath, locale, meta);
    if (!finalized.ok) {
      return { status: "error", errorCode: finalized.errorCode };
    }
    return { status: "authenticated", redirectTo: finalized.redirectTo };
  }

  return { status: "error", errorCode: "TELEGRAM_OIDC_INVALID_STATE" };
}
