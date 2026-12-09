import { describe, expect, it } from "vitest";
import { parseServerEnv } from "@/config/env.schema";
import {
  decryptSecretWithKeyring,
  encryptSecretWithKeyring,
  rotateEncryptedSecret,
  type SecretKeyring,
} from "@/lib/crypto/secret-box";

const TEST_KEY_V1 = Buffer.from("0123456789abcdef0123456789abcdef", "utf8");
const TEST_KEY_V2 = Buffer.from("fedcba9876543210fedcba9876543210", "utf8");

describe("Telegram Bot Setup — Environment & AES-256-GCM Encrypted Storage", () => {
  it("accepts TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME, and TELEGRAM_BOT_NAME exclusively in server env", () => {
    const parsed = parseServerEnv({
      NODE_ENV: "production",
      APP_URL: "https://robo.example.com",
      NEXT_PUBLIC_APP_URL: "https://robo.example.com",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/robo",
      TELEGRAM_BOT_TOKEN: "123456789:AA_ExampleEnvBotToken",
      TELEGRAM_BOT_USERNAME: "robo_official_bot",
      TELEGRAM_BOT_NAME: "ROBO Community Bot",
    });

    expect(parsed.TELEGRAM_BOT_TOKEN).toBe("123456789:AA_ExampleEnvBotToken");
    expect(parsed.TELEGRAM_BOT_USERNAME).toBe("robo_official_bot");
    expect(parsed.TELEGRAM_BOT_NAME).toBe("ROBO Community Bot");
  });

  it("encrypts the Telegram Bot Token at rest with AES-256-GCM and produces a safe masked hint", () => {
    const keyring: SecretKeyring = {
      activeVersion: "v1",
      keys: { v1: TEST_KEY_V1 },
    };
    const sampleToken = "7123456789:AAH_ExampleSecretBotTokenValue_9988";

    const encrypted = encryptSecretWithKeyring(sampleToken, keyring);

    expect(encrypted.keyVersion).toBe("v1");
    expect(encrypted.ciphertext).not.toContain(sampleToken);
    expect(encrypted.maskedHint).not.toContain("AAH_ExampleSecret");
    expect(encrypted.maskedHint.length).toBeLessThan(sampleToken.length);

    const decrypted = decryptSecretWithKeyring(encrypted.ciphertext, keyring);
    expect(decrypted).toBe(sampleToken);
  });

  it("rejects tampered ciphertext (authenticated encryption integrity)", () => {
    const keyring: SecretKeyring = {
      activeVersion: "v1",
      keys: { v1: TEST_KEY_V1 },
    };
    const encrypted = encryptSecretWithKeyring("987654321:AA_TamperTestToken", keyring);
    const parts = encrypted.ciphertext.split(":");
    parts[parts.length - 1] = "AAAA" + (parts[parts.length - 1]?.slice(4) ?? "");
    const tampered = parts.join(":");

    expect(() => decryptSecretWithKeyring(tampered, keyring)).toThrow();
  });

  it("supports seamless encryption key rotation without losing the saved bot token", () => {
    const v1Ring: SecretKeyring = {
      activeVersion: "v1",
      keys: { v1: TEST_KEY_V1 },
    };
    const v2Ring: SecretKeyring = {
      activeVersion: "v2",
      keys: {
        v2: TEST_KEY_V2,
        v1: TEST_KEY_V1,
      },
    };

    const token = "555666777:AA_RotationTestToken_12345";
    const encV1 = encryptSecretWithKeyring(token, v1Ring);
    const rotated = rotateEncryptedSecret(encV1.ciphertext, v2Ring);

    expect(rotated.keyVersion).toBe("v2");
    expect(decryptSecretWithKeyring(rotated.ciphertext, v2Ring)).toBe(token);
  });
});
