import { generateKeyPairSync, sign } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PERMISSIONS } from "@/modules/rbac";

const mocks = vi.hoisted(() => ({
  telegramOidcStateFindUnique: vi.fn(),
  telegramOidcStateUpdateMany: vi.fn(),
  telegramMemberLinkFindUnique: vi.fn(),
  telegramMemberLinkUpdate: vi.fn(),
  userFindUnique: vi.fn(),
  userUpdate: vi.fn(),
  createSession: vi.fn(),
  buildAuthPrincipalForUser: vi.fn(),
  recordAuditEvent: vi.fn(),
  dispatchSystemTelegramEvent: vi.fn(),
  loggerInfo: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  getPrismaClient: () => ({
    telegramOidcState: {
      findUnique: mocks.telegramOidcStateFindUnique,
      updateMany: mocks.telegramOidcStateUpdateMany,
    },
    telegramMemberLink: {
      findUnique: mocks.telegramMemberLinkFindUnique,
      update: mocks.telegramMemberLinkUpdate,
    },
    user: {
      findUnique: mocks.userFindUnique,
      update: mocks.userUpdate,
    },
  }),
}));

vi.mock("@/modules/auth/services/session.service", () => ({
  createSession: mocks.createSession,
  buildAuthPrincipalForUser: mocks.buildAuthPrincipalForUser,
}));

vi.mock("@/modules/audit", () => ({
  recordAuditEvent: mocks.recordAuditEvent,
}));

vi.mock("@/modules/telegram-server", () => ({
  dispatchSystemTelegramEvent: mocks.dispatchSystemTelegramEvent,
  getActiveTelegramBotRuntimeConfig: vi.fn(),
}));

vi.mock("@/lib/logging", () => ({
  logger: {
    info: mocks.loggerInfo,
    error: mocks.loggerError,
  },
}));

import { GET as callbackGet } from "@/app/api/auth/telegram/callback/route";
import { completeTelegramOidcCallback } from "@/modules/auth/services/telegram-oidc.service";

describe("Telegram OIDC Callback Flow & Error Handling", () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const publicJwk = publicKey.export({ format: "jwk" }) as JsonWebKey;
  const kid = "test-tg-kid";

  function makeSignedIdToken(overrides?: Record<string, unknown>): string {
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid })).toString(
      "base64url",
    );
    const payload = Buffer.from(
      JSON.stringify({
        iss: "https://oauth.telegram.org",
        aud: "tg-client-id",
        exp: Math.floor(Date.now() / 1000) + 300,
        nonce: "valid-nonce",
        sub: "8761830406",
        ...overrides,
      }),
    ).toString("base64url");
    const sig = sign("RSA-SHA256", Buffer.from(`${header}.${payload}`), privateKey).toString(
      "base64url",
    );
    return `${header}.${payload}.${sig}`;
  }

  function mockValidState(overrides?: Record<string, unknown>) {
    mocks.telegramOidcStateFindUnique.mockResolvedValue({
      id: "state-1",
      state: "valid-state",
      nonce: "valid-nonce",
      codeVerifier: "valid-verifier",
      locale: "en",
      nextPath: "/en/workspace",
      expiresAt: new Date(Date.now() + 60_000),
      usedAt: null,
      ...overrides,
    });
    mocks.telegramOidcStateUpdateMany.mockResolvedValue({ count: 1 });
  }

  function mockFetchSuccess(idToken: string) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        const s = String(url);
        if (s.includes("/token")) {
          return new Response(JSON.stringify({ id_token: idToken }), { status: 200 });
        }
        if (s.includes("jwks.json")) {
          return new Response(JSON.stringify({ keys: [{ ...publicJwk, kid }] }), { status: 200 });
        }
        return new Response("Not found", { status: 404 });
      }),
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.TELEGRAM_OIDC_CLIENT_ID = "tg-client-id";
    process.env.TELEGRAM_OIDC_CLIENT_SECRET = "tg-client-secret";
    process.env.APP_URL = "https://robo-community.vercel.app";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("redirects an ordinary committee member (or user with no admin permission) to /en/workspace", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken());
    mocks.telegramMemberLinkFindUnique.mockResolvedValue({
      id: "link-1",
      userId: "user-1",
      unlinkedAt: null,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: "user-1",
      displayName: "Member One",
      username: "member1",
      status: "ACTIVE",
    });
    mocks.buildAuthPrincipalForUser.mockResolvedValue({
      userId: "user-1",
      systemRole: "STUDENT",
      accountStatus: "ACTIVE",
      effectiveGrants: [],
    });

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: true, redirectTo: "/en/workspace" });
    expect(mocks.createSession).toHaveBeenCalledTimes(1);
    expect(mocks.loggerInfo).toHaveBeenCalledWith(
      "Telegram OIDC stage",
      expect.objectContaining({ stage: "dashboard_resolved" }),
    );
  });

  it("redirects a board/committee admin with ADMIN_DASHBOARD_VIEW to /en/admin", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken());
    mocks.telegramMemberLinkFindUnique.mockResolvedValue({
      id: "link-1",
      userId: "admin-1",
      unlinkedAt: null,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: "admin-1",
      displayName: "Board Head",
      username: "boardhead",
      status: "ACTIVE",
    });
    mocks.buildAuthPrincipalForUser.mockResolvedValue({
      userId: "admin-1",
      systemRole: "STUDENT",
      accountStatus: "ACTIVE",
      effectiveGrants: [
        {
          key: PERMISSIONS.ADMIN_DASHBOARD_VIEW,
          scope: "GLOBAL",
          committeeId: null,
          source: "FUNCTIONAL_ROLE",
        },
      ],
    });

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: true, redirectTo: "/en/admin" });
    expect(mocks.createSession).toHaveBeenCalledTimes(1);
  });

  it("rejects inactive principal BEFORE creating any session", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken());
    mocks.telegramMemberLinkFindUnique.mockResolvedValue({
      id: "link-1",
      userId: "inactive-user",
      unlinkedAt: null,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: "inactive-user",
      displayName: "Inactive",
      username: "inactive",
      status: "ACTIVE",
    });
    mocks.buildAuthPrincipalForUser.mockResolvedValue(null);

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: false, locale: "en", errorCode: "ACCOUNT_INACTIVE" });
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("rejects unlinked Telegram accounts cleanly", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken());
    mocks.telegramMemberLinkFindUnique.mockResolvedValue(null);

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: false, locale: "en", errorCode: "TELEGRAM_NOT_LINKED" });
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("handles token exchange failure safely", async () => {
    mockValidState();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("bad_request", { status: 400 })),
    );

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({
      ok: false,
      locale: "en",
      errorCode: "TELEGRAM_OIDC_TOKEN_EXCHANGE_FAILED",
    });
  });

  it("rejects invalid ID token signatures or wrong nonce", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken({ nonce: "wrong-nonce" }));

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({
      ok: false,
      locale: "en",
      errorCode: "TELEGRAM_OIDC_SIGNATURE_INVALID",
    });
  });

  it("catches session creation failure and logs failing stage without throwing 500", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken());
    mocks.telegramMemberLinkFindUnique.mockResolvedValue({
      id: "link-1",
      userId: "user-1",
      unlinkedAt: null,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: "user-1",
      displayName: "Member One",
      username: "member1",
      status: "ACTIVE",
    });
    mocks.buildAuthPrincipalForUser.mockResolvedValue({
      userId: "user-1",
      systemRole: "STUDENT",
      accountStatus: "ACTIVE",
      effectiveGrants: [],
    });
    mocks.createSession.mockRejectedValueOnce(new Error("DB session insert failed"));

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: false, locale: "en", errorCode: "TELEGRAM_OIDC_FAILED" });
    expect(mocks.loggerError).toHaveBeenCalledWith(
      "Telegram OIDC callback failed unexpectedly",
      expect.objectContaining({ stage: "robo_account_validated" }),
    );
  });

  it("catches principal/dashboard resolution failure before session creation", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken());
    mocks.telegramMemberLinkFindUnique.mockResolvedValue({
      id: "link-1",
      userId: "user-1",
      unlinkedAt: null,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: "user-1",
      displayName: "Member One",
      username: "member1",
      status: "ACTIVE",
    });
    mocks.buildAuthPrincipalForUser.mockRejectedValueOnce(new Error("RBAC query failed"));

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: false, locale: "en", errorCode: "TELEGRAM_OIDC_FAILED" });
    expect(mocks.createSession).not.toHaveBeenCalled();
    expect(mocks.loggerError).toHaveBeenCalledWith(
      "Telegram OIDC callback failed unexpectedly",
      expect.objectContaining({ stage: "telegram_account_matched" }),
    );
  });

  it("rejects replayed authorization state", async () => {
    mockValidState({ usedAt: new Date() });
    const res1 = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res1).toEqual({ ok: false, locale: "en", errorCode: "TELEGRAM_OIDC_INVALID_STATE" });

    mockValidState();
    mocks.telegramOidcStateUpdateMany.mockResolvedValue({ count: 0 });
    const res2 = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res2).toEqual({ ok: false, locale: "en", errorCode: "TELEGRAM_OIDC_REPLAYED" });
  });

  it("callback route redirects safely on unexpected error instead of returning HTTP 500", async () => {
    mocks.telegramOidcStateFindUnique.mockRejectedValueOnce(new Error("Unexpected DB outage"));
    const req = new NextRequest(
      "https://robo-community.vercel.app/api/auth/telegram/callback?code=c1&state=s1",
    );
    const response = await callbackGet(req);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://robo-community.vercel.app/en/login?tg_error=TELEGRAM_OIDC_FAILED",
    );
  });

  it("handles oversized >64-bit BIGINT Telegram OIDC sub without precision loss and binds via id claim", async () => {
    const oversizedSub = "11870219716579563635";
    const telegramNumericId = "8761830406";
    mockValidState();
    mockFetchSuccess(makeSignedIdToken({ sub: oversizedSub, id: telegramNumericId }));

    // 1st lookup by telegramOidcSub returns null; 2nd lookup by telegramUserId returns the linked account
    mocks.telegramMemberLinkFindUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: "link-1",
      userId: "user-1",
      telegramUserId: telegramNumericId,
      telegramOidcSub: null,
      unlinkedAt: null,
    });
    mocks.userFindUnique.mockResolvedValue({
      id: "user-1",
      displayName: "Omar",
      username: "omar",
      status: "ACTIVE",
    });
    mocks.buildAuthPrincipalForUser.mockResolvedValue({
      userId: "user-1",
      systemRole: "STUDENT",
      accountStatus: "ACTIVE",
      effectiveGrants: [],
    });

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({ ok: true, redirectTo: "/en/workspace" });
    expect(mocks.telegramMemberLinkFindUnique).toHaveBeenNthCalledWith(1, {
      where: { telegramOidcSub: oversizedSub },
    });
    expect(mocks.telegramMemberLinkFindUnique).toHaveBeenNthCalledWith(2, {
      where: { telegramUserId: telegramNumericId },
    });
    expect(mocks.telegramMemberLinkUpdate).toHaveBeenCalledWith({
      where: { id: "link-1" },
      data: { telegramOidcSub: oversizedSub },
    });
  });

  it("rejects empty or invalid sub claims safely", async () => {
    mockValidState();
    mockFetchSuccess(makeSignedIdToken({ sub: "" }));

    const res = await completeTelegramOidcCallback("auth-code", "valid-state", {});
    expect(res).toEqual({
      ok: false,
      locale: "en",
      errorCode: "TELEGRAM_OIDC_SIGNATURE_INVALID",
    });
    expect(mocks.telegramMemberLinkFindUnique).not.toHaveBeenCalled();
  });
});
