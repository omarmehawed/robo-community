import crypto from "node:crypto";

/**
 * Parses a 32-byte key from either 64-char hex or base64 encoding.
 * Rejects any key that is not strictly 32 bytes (256 bits) per Q2 requirements.
 */
export function parseExact32ByteKey(rawKey: string): Buffer {
  const trimmed = rawKey.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return Buffer.from(trimmed, "hex");
  }
  const b64 = Buffer.from(trimmed, "base64");
  if (b64.length === 32) {
    return b64;
  }
  const utf8 = Buffer.from(trimmed, "utf8");
  if (utf8.length === 32) {
    return utf8;
  }
  throw new Error(
    "SECRET_ENCRYPTION_KEY must be exactly 32 bytes (64 hex chars, 44-char base64, or 32 ASCII bytes).",
  );
}

export interface SecretKeyring {
  activeVersion: string;
  keys: Record<string, Buffer>;
}

/**
 * Builds a versioned keyring from environment variables:
 * - `SECRET_ENCRYPTION_KEY` (active 32-byte key)
 * - `SECRET_ENCRYPTION_KEY_VERSION` (default: "v1")
 * - `SECRET_ENCRYPTION_PREVIOUS_KEYS` (optional comma-separated `v0=<key>,...` for zero-downtime key rotation)
 */
export function loadKeyringFromEnv(
  env: Record<string, string | undefined> = process.env,
): SecretKeyring | null {
  const activeRaw = env.SECRET_ENCRYPTION_KEY?.trim();
  if (!activeRaw) return null;

  const activeVersion = (env.SECRET_ENCRYPTION_KEY_VERSION?.trim() || "v1").replace(
    /[^a-zA-Z0-9_-]/g,
    "",
  );
  const keys: Record<string, Buffer> = {
    [activeVersion]: parseExact32ByteKey(activeRaw),
  };

  const prevRaw = env.SECRET_ENCRYPTION_PREVIOUS_KEYS?.trim();
  if (prevRaw) {
    for (const pair of prevRaw.split(",")) {
      const idx = pair.indexOf("=");
      if (idx <= 0) continue;
      const ver = pair.slice(0, idx).trim();
      const val = pair.slice(idx + 1).trim();
      if (ver && val) {
        keys[ver] = parseExact32ByteKey(val);
      }
    }
  }

  return { activeVersion, keys };
}

export interface EncryptedEnvelope {
  ciphertext: string;
  keyVersion: string;
  maskedHint: string;
}

export function maskSecretHint(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return "••••";
  return `••••••••${trimmed.slice(-4)}`;
}

/**
 * Encrypts a secret with AES-256-GCM using a unique 96-bit random nonce per operation.
 * Output format: `<version>:<iv_b64>:<tag_b64>:<ciphertext_b64>`.
 */
export function encryptSecretWithKeyring(
  plaintext: string,
  keyring: SecretKeyring,
): EncryptedEnvelope {
  const key = keyring.keys[keyring.activeVersion];
  if (!key || key.length !== 32) {
    throw new Error(
      `Active encryption key version "${keyring.activeVersion}" is missing or invalid.`,
    );
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: `${keyring.activeVersion}:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`,
    keyVersion: keyring.activeVersion,
    maskedHint: maskSecretHint(plaintext),
  };
}

/**
 * Decrypts a versioned AES-256-GCM envelope using the matching key version from the keyring.
 * Fails immediately on authentication tag tampering or missing key version.
 */
export function decryptSecretWithKeyring(envelope: string, keyring: SecretKeyring): string {
  const parts = envelope.split(":");
  if (parts.length !== 4) {
    throw new Error("Malformed encrypted secret envelope.");
  }
  const [version, ivB64, tagB64, dataB64] = parts as [string, string, string, string];
  const key = keyring.keys[version];
  if (!key || key.length !== 32) {
    throw new Error(`Encryption key version "${version}" is not available in keyring.`);
  }

  const iv = Buffer.from(ivB64, "base64");
  const authTag = Buffer.from(tagB64, "base64");
  const encrypted = Buffer.from(dataB64, "base64");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Safe key rotation helper: decrypts with old key version, re-encrypts with active key version,
 * and verifies decryption roundtrip before returning.
 */
export function rotateEncryptedSecret(
  existingEnvelope: string,
  keyring: SecretKeyring,
): EncryptedEnvelope {
  const plaintext = decryptSecretWithKeyring(existingEnvelope, keyring);
  const reencrypted = encryptSecretWithKeyring(plaintext, keyring);
  const verified = decryptSecretWithKeyring(reencrypted.ciphertext, keyring);
  if (verified !== plaintext) {
    throw new Error("Key rotation verification failed.");
  }
  return reencrypted;
}

export function constantTimeTokenEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
