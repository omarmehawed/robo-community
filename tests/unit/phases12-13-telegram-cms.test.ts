import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  constantTimeTokenEqual,
  decryptSecretWithKeyring,
  encryptSecretWithKeyring,
  parseExact32ByteKey,
  rotateEncryptedSecret,
} from "@/lib/crypto/secret-box";
import { redactSensitiveData } from "@/lib/logging/redact";
import {
  cmsPageContentSchema,
  isCmsContentComplete,
  isSafeCmsUrl,
  isValidCmsTransition,
} from "@/modules/cms-server";
import {
  classifyTelegramHttpError,
  computeRetryDelayMs,
  renderSafeTelegramTemplate,
  validateTemplateVariables,
} from "@/modules/telegram-server";

describe("Phase 12 — AES-256-GCM Secret Encryption & Key Rotation (Q2)", () => {
  const keyV1 = crypto.randomBytes(32);
  const keyV2 = crypto.randomBytes(32);

  it("enforces exact 32-byte keys and rejects short keys", () => {
    expect(parseExact32ByteKey(keyV1.toString("hex")).length).toBe(32);
    expect(parseExact32ByteKey(keyV1.toString("base64")).length).toBe(32);
    expect(() => parseExact32ByteKey("too-short-key")).toThrow();
  });

  it("encrypts with unique nonces, detects tampering, and safely rotates key versions", () => {
    const keyringV1 = { activeVersion: "v1", keys: { v1: keyV1 } };
    const secret = "123456789:AAHfakeTokenValueForTestingOnly1234567890";

    const enc1 = encryptSecretWithKeyring(secret, keyringV1);
    const enc2 = encryptSecretWithKeyring(secret, keyringV1);
    expect(enc1.ciphertext).not.toBe(enc2.ciphertext); // unique nonce
    expect(enc1.keyVersion).toBe("v1");
    expect(enc1.maskedHint).toBe("••••••••7890");
    expect(decryptSecretWithKeyring(enc1.ciphertext, keyringV1)).toBe(secret);

    // Tampered ciphertext must fail authentication tag verification
    const tampered = `${enc1.ciphertext.slice(0, -4)}AAAA`;
    expect(() => decryptSecretWithKeyring(tampered, keyringV1)).toThrow();

    // Safe key rotation from v1 -> v2 preserving v1 during migration
    const keyringV2 = { activeVersion: "v2", keys: { v1: keyV1, v2: keyV2 } };
    const rotated = rotateEncryptedSecret(enc1.ciphertext, keyringV2);
    expect(rotated.keyVersion).toBe("v2");
    expect(decryptSecretWithKeyring(rotated.ciphertext, keyringV2)).toBe(secret);
  });

  it("redacts Telegram bot tokens from log strings and verifies secrets in constant time", () => {
    const scrubbed = redactSensitiveData(
      "Error calling /bot123456789:AAHfakeTokenValueForTestingOnly1234567890/getMe",
    );
    expect(String(scrubbed)).not.toContain("AAHfakeTokenValue");
    expect(String(scrubbed)).toContain("[REDACTED]");
    expect(constantTimeTokenEqual("secret-abc", "secret-abc")).toBe(true);
    expect(constantTimeTokenEqual("secret-abc", "secret-xyz")).toBe(false);
  });
});

describe("Phase 12 — Telegram Template Safety, Error Classification & Backoff (Q3)", () => {
  it("validates allowed variables and HTML-escapes injected tags", () => {
    expect(validateTemplateVariables("Hello {{memberName}}, task {{taskTitle}}").valid).toBe(true);
    expect(validateTemplateVariables("Hello {{process.env}}").valid).toBe(false);

    const rendered = renderSafeTelegramTemplate("Hi {{memberName}}: {{taskTitle}}", {
      memberName: "<script>alert(1)</script>",
      taskTitle: "PCB & Motors",
    });
    expect(rendered).not.toContain("<script>");
    expect(rendered).toContain("&lt;script&gt;");
    expect(rendered).toContain("PCB &amp; Motors");
  });

  it("classifies transient vs permanent Telegram errors and computes exponential backoff", () => {
    expect(classifyTelegramHttpError(429)).toEqual({ category: "RATE_LIMITED", retryable: true });
    expect(classifyTelegramHttpError(502)).toEqual({
      category: "NETWORK_TRANSIENT",
      retryable: true,
    });
    expect(classifyTelegramHttpError(401)).toEqual({ category: "UNAUTHORIZED", retryable: false });
    expect(classifyTelegramHttpError(403, "Forbidden: bot was blocked by the user")).toEqual({
      category: "BOT_BLOCKED",
      retryable: false,
    });

    expect(computeRetryDelayMs(1)).toBe(60_000);
    expect(computeRetryDelayMs(2)).toBe(300_000);
    expect(computeRetryDelayMs(1, 120)).toBe(120_000);
  });
});

describe("Phase 13 — Structured CMS Schema, Safe URLs & Publish Transitions", () => {
  it("rejects javascript: URLs and protected internal routes in CMS links", () => {
    expect(isSafeCmsUrl("https://robo-community.org")).toBe(true);
    expect(isSafeCmsUrl("/en/committees")).toBe(true);
    expect(isSafeCmsUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeCmsUrl("/en/admin/settings")).toBe(false);
    expect(isSafeCmsUrl("//evil.example")).toBe(false);
  });

  it("validates structured blocks, translation completeness, and publishing transitions", () => {
    const validPage = cmsPageContentSchema.parse({
      blocks: [
        { type: "HERO", heading: "ROBO Robotics", body: "Student-led engineering community." },
      ],
    });
    expect(isCmsContentComplete(validPage)).toBe(true);
    expect(isCmsContentComplete({ blocks: [] })).toBe(false);

    expect(isValidCmsTransition("DRAFT", "IN_REVIEW")).toBe(true);
    expect(isValidCmsTransition("IN_REVIEW", "APPROVED")).toBe(true);
    expect(isValidCmsTransition("APPROVED", "PUBLISHED")).toBe(true);
    expect(isValidCmsTransition("ARCHIVED", "PUBLISHED")).toBe(false);
  });
});
