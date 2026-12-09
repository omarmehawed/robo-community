import { createHash, createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyTelegramWidgetHash } from "@/modules/auth/services/telegram-oidc.service";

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
