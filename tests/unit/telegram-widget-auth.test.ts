import { createHash, createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildPkceChallenge,
  resolveTelegramOidcRedirectUri,
  verifyTelegramWidgetHash,
} from "@/modules/auth/services/telegram-oidc.service";

describe("Telegram OIDC Dynamic Callback & PKCE", () => {
  const originalAppUrl = process.env.APP_URL;
  const originalPublicAppUrl = process.env.NEXT_PUBLIC_APP_URL;

  afterEach(() => {
    if (originalAppUrl === undefined) {
      delete process.env.APP_URL;
    } else {
      process.env.APP_URL = originalAppUrl;
    }
    if (originalPublicAppUrl === undefined) {
      delete process.env.NEXT_PUBLIC_APP_URL;
    } else {
      process.env.NEXT_PUBLIC_APP_URL = originalPublicAppUrl;
    }
  });

  it("prefers APP_URL over NEXT_PUBLIC_APP_URL and strips trailing slashes", () => {
    process.env.APP_URL = "https://robo-community.vercel.app/";
    process.env.NEXT_PUBLIC_APP_URL = "https://fallback.example.com";

    expect(resolveTelegramOidcRedirectUri()).toEqual({
      ok: true,
      redirectUri: "https://robo-community.vercel.app/api/auth/telegram/callback",
    });
  });

  it("falls back to NEXT_PUBLIC_APP_URL when APP_URL is unset", () => {
    delete process.env.APP_URL;
    process.env.NEXT_PUBLIC_APP_URL = "https://robo-community.vercel.app";

    expect(resolveTelegramOidcRedirectUri()).toEqual({
      ok: true,
      redirectUri: "https://robo-community.vercel.app/api/auth/telegram/callback",
    });
  });

  it("fails clearly when both APP_URL and NEXT_PUBLIC_APP_URL are missing or invalid", () => {
    delete process.env.APP_URL;
    delete process.env.NEXT_PUBLIC_APP_URL;
    expect(resolveTelegramOidcRedirectUri()).toEqual({
      ok: false,
      errorCode: "APP_URL_UNCONFIGURED",
    });

    process.env.APP_URL = "not-a-valid-url";
    expect(resolveTelegramOidcRedirectUri()).toEqual({
      ok: false,
      errorCode: "APP_URL_UNCONFIGURED",
    });
  });

  it("computes S256 PKCE challenge deterministically", () => {
    const verifier = "test-verifier-123";
    const expected = createHash("sha256").update(verifier).digest("base64url");
    expect(buildPkceChallenge(verifier)).toBe(expected);
  });
});

describe("Telegram Widget HMAC-SHA256 Authentication", () => {
  const botToken = "123456789:AAH_test_bot_token_for_hmac_verification";

  function signPayload(data: Record<string, string | number>): string {
    const checkString = Object.entries(data)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");
    const secret = createHash("sha256").update(botToken).digest();
    return createHmac("sha256", secret).update(checkString).digest("hex");
  }

  it("verifies a valid Telegram login payload signature", () => {
    const base = {
      id: 8761830406,
      first_name: "Omar",
      username: "omarmehawed",
      auth_date: 1796848000,
    };
    const hash = signPayload(base);
    expect(verifyTelegramWidgetHash({ ...base, hash }, botToken)).toBe(true);
  });

  it("rejects tampered payloads or wrong bot tokens", () => {
    const base = {
      id: 8761830406,
      first_name: "Omar",
      auth_date: 1796848000,
    };
    const hash = signPayload(base);
    expect(verifyTelegramWidgetHash({ ...base, id: 999999, hash }, botToken)).toBe(false);
    expect(verifyTelegramWidgetHash({ ...base, hash }, "123456789:WRONG_TOKEN")).toBe(false);
    expect(verifyTelegramWidgetHash({ ...base, hash: "invalid" }, botToken)).toBe(false);
  });
});
