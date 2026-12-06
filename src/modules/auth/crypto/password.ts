import crypto from "node:crypto";

/**
 * Approved OWASP-recommended scrypt parameters (Phase 4 Q3):
 * N = 2^17 (131072), r = 8, p = 1, keylen = 64 bytes, maxmem = 256 MiB.
 * Non-blocking async derivation with unique 16-byte random salt per password.
 */
export const SCRYPT_PARAMS = {
  N: 131072,
  r: 8,
  p: 1,
  keylen: 64,
  maxmem: 256 * 1024 * 1024,
} as const;

const SALT_BYTES = 16;

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: crypto.ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

/**
 * Hashes a plaintext password using async Node.js `crypto.scrypt`.
 * Encoded format stores algorithm and parameters for future parameter upgrades:
 *   scrypt$N=131072,r=8,p=1$<salt_base64url>$<derived_base64url>
 */
export async function hashPassword(plaintext: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_BYTES);
  const derived = await scryptAsync(plaintext, salt, SCRYPT_PARAMS.keylen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
    maxmem: SCRYPT_PARAMS.maxmem,
  });

  return [
    "scrypt",
    `N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p}`,
    salt.toString("base64url"),
    derived.toString("base64url"),
  ].join("$");
}

/**
 * Verifies a plaintext password against an encoded scrypt hash using constant-time comparison.
 */
export async function verifyPassword(plaintext: string, encodedHash: string): Promise<boolean> {
  const parts = encodedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "scrypt") {
    return false;
  }

  const paramPairs = Object.fromEntries(
    (parts[1] ?? "").split(",").map((entry) => {
      const [k, v] = entry.split("=");
      return [k, Number(v)];
    }),
  ) as { N?: number; r?: number; p?: number };

  if (
    !paramPairs.N ||
    !paramPairs.r ||
    !paramPairs.p ||
    !Number.isInteger(paramPairs.N) ||
    !Number.isInteger(paramPairs.r) ||
    !Number.isInteger(paramPairs.p)
  ) {
    return false;
  }

  const salt = Buffer.from(parts[2] ?? "", "base64url");
  const expected = Buffer.from(parts[3] ?? "", "base64url");
  if (salt.length === 0 || expected.length === 0) {
    return false;
  }

  const requiredMem = 128 * paramPairs.N * paramPairs.r;
  const maxmem = Math.max(SCRYPT_PARAMS.maxmem, requiredMem * 2);

  const derived = await scryptAsync(plaintext, salt, expected.length, {
    N: paramPairs.N,
    r: paramPairs.r,
    p: paramPairs.p,
    maxmem,
  });

  if (derived.length !== expected.length) {
    return false;
  }

  return crypto.timingSafeEqual(derived, expected);
}

/**
 * Generates a high-entropy 32-byte (256-bit) cryptographically secure opaque token.
 */
export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/**
 * Computes the SHA-256 hex digest of a high-entropy opaque token for safe DB storage.
 * Acceptable for high-entropy random secrets (sessions, activation tokens, reset tokens).
 */
export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}
