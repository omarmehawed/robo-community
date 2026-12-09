import "server-only";
import crypto from "node:crypto";
import { getServerEnv } from "@/config/env.server";
import { AppError, ValidationError } from "@/lib/errors";
import { assertValidStorageKey } from "./validation";

export interface R2Status {
  configured: boolean;
  bucket: string | null;
  maxUploadBytes: number;
  publicBaseUrl: string | null;
}

export interface R2ObjectMetadata {
  exists: boolean;
  contentType: string | null;
  contentLength: number | null;
  etag: string | null;
  lastModified: string | null;
}

export interface R2HealthReport {
  ok: boolean;
  configured: boolean;
  bucket: string | null;
  latencyMs: number;
  error?: string;
}

interface ResolvedR2Credentials {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  maxUploadBytes: number;
  publicBaseUrl: string | null;
}

function resolveR2Credentials(): ResolvedR2Credentials | null {
  const env = getServerEnv();
  const maxUploadBytes = (env.R2_MAX_UPLOAD_MB ?? 10) * 1024 * 1024;
  if (
    !env.R2_ACCESS_KEY_ID ||
    !env.R2_SECRET_ACCESS_KEY ||
    !env.R2_BUCKET_NAME ||
    (!env.R2_ENDPOINT && !env.R2_ACCOUNT_ID)
  ) {
    return null;
  }

  const endpoint = (
    env.R2_ENDPOINT ?? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
  ).replace(/\/$/, "");

  return {
    endpoint,
    bucket: env.R2_BUCKET_NAME,
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    maxUploadBytes,
    publicBaseUrl: env.R2_PUBLIC_BASE_URL ? env.R2_PUBLIC_BASE_URL.replace(/\/$/, "") : null,
  };
}

export function getR2ConfigStatus(): R2Status {
  const env = getServerEnv();
  const creds = resolveR2Credentials();
  return {
    configured: creds !== null,
    bucket: creds?.bucket ?? null,
    maxUploadBytes: (env.R2_MAX_UPLOAD_MB ?? 10) * 1024 * 1024,
    publicBaseUrl: creds?.publicBaseUrl ?? null,
  };
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function encodeS3Path(key: string): string {
  return key
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function requireR2Credentials(): ResolvedR2Credentials {
  const creds = resolveR2Credentials();
  if (!creds) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 503,
      message:
        "Cloudflare R2 durable storage is not configured in this environment. Configure R2_* environment variables.",
      expose: true,
    });
  }
  return creds;
}

/**
 * Signs an S3-compatible Cloudflare R2 HTTP request using AWS Signature Version 4.
 * Credentials remain strictly server-side and are never returned to clients.
 */
async function signedR2Fetch(
  method: "PUT" | "GET" | "HEAD" | "DELETE",
  storageKey: string | null,
  options?: { body?: Buffer; contentType?: string },
): Promise<Response> {
  const creds = requireR2Credentials();
  if (storageKey !== null) {
    assertValidStorageKey(storageKey);
  }

  const pathname = storageKey ? `/${creds.bucket}/${encodeS3Path(storageKey)}` : `/${creds.bucket}`;
  const url = new URL(`${creds.endpoint}${pathname}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const payloadHash = sha256Hex(options?.body ?? "");
  const headersToSign: Record<string, string> = {
    host: url.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (options?.contentType) {
    headersToSign["content-type"] = options.contentType;
  }

  const sortedHeaderKeys = Object.keys(headersToSign).sort();
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${headersToSign[k]}\n`).join("");
  const signedHeaders = sortedHeaderKeys.join(";");

  const canonicalRequest = [
    method,
    url.pathname,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${creds.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${creds.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const fetchHeaders: Record<string, string> = {
    Authorization: authorization,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (options?.contentType) {
    fetchHeaders["Content-Type"] = options.contentType;
  }

  return fetch(url.toString(), {
    method,
    headers: fetchHeaders,
    ...(options?.body ? { body: new Uint8Array(options.body) } : {}),
  });
}

/**
 * Generates a short-lived AWS SigV4 presigned GET URL for an authorized object.
 * TTL is clamped between 30 and 900 seconds (default 300 seconds = 5 minutes).
 * Never exposes `secretAccessKey`.
 */
export function createPresignedR2GetUrl(
  storageKey: string,
  expiresInSeconds = 300,
  now: Date = new Date(),
): { url: string; expiresAt: Date } {
  assertValidStorageKey(storageKey);
  const creds = requireR2Credentials();

  const ttl = Math.min(900, Math.max(30, Math.floor(expiresInSeconds)));
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;

  const pathname = `/${creds.bucket}/${encodeS3Path(storageKey)}`;
  const url = new URL(`${creds.endpoint}${pathname}`);

  const queryParams: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${creds.accessKeyId}/${credentialScope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(ttl)],
    ["X-Amz-SignedHeaders", "host"],
  ];
  queryParams.sort(([a], [b]) => a.localeCompare(b));

  const canonicalQuery = queryParams
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

  const canonicalRequest = [
    "GET",
    url.pathname,
    canonicalQuery,
    `host:${url.host}\n`,
    "host",
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${creds.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign, "utf8")
    .digest("hex");

  return {
    url: `${url.origin}${url.pathname}?${canonicalQuery}&X-Amz-Signature=${signature}`,
    expiresAt: new Date(now.getTime() + ttl * 1000),
  };
}

/**
 * Builds the controlled public-serving URL for an object strictly under `public/`.
 * Rejects any `private/` key immediately so private objects can never leak a public URL.
 */
export function buildPublicStorageUrl(storageKey: string): string {
  try {
    assertValidStorageKey(storageKey, "PUBLIC");
  } catch (err) {
    throw new ValidationError(
      err instanceof Error ? err.message : "Only public/ objects may have a public URL.",
    );
  }
  const status = getR2ConfigStatus();
  if (status.publicBaseUrl) {
    return `${status.publicBaseUrl}/${encodeS3Path(storageKey)}`;
  }
  return `/api/public-media/${encodeS3Path(storageKey)}`;
}

export async function putR2Object(
  storageKey: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  const res = await signedR2Fetch("PUT", storageKey, { body, contentType });
  if (!res.ok) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 502,
      message: "Failed to upload object to Cloudflare R2 storage.",
    });
  }
}

export async function getR2Object(storageKey: string): Promise<{
  body: Buffer;
  contentType: string;
}> {
  const res = await signedR2Fetch("GET", storageKey);
  if (res.status === 404) {
    throw new AppError({
      code: "NOT_FOUND",
      httpStatus: 404,
      message: "Stored file object not found in R2.",
    });
  }
  if (!res.ok) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 502,
      message: "Failed to retrieve object from Cloudflare R2 storage.",
    });
  }
  const arrayBuffer = await res.arrayBuffer();
  return {
    body: Buffer.from(arrayBuffer),
    contentType: res.headers.get("content-type") ?? "application/octet-stream",
  };
}

export async function headR2Object(storageKey: string): Promise<R2ObjectMetadata> {
  const res = await signedR2Fetch("HEAD", storageKey);
  if (res.status === 404) {
    return {
      exists: false,
      contentType: null,
      contentLength: null,
      etag: null,
      lastModified: null,
    };
  }
  if (!res.ok) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 502,
      message: "Failed to inspect object metadata in Cloudflare R2 storage.",
    });
  }
  const rawLen = res.headers.get("content-length");
  return {
    exists: true,
    contentType: res.headers.get("content-type"),
    contentLength: rawLen ? Number.parseInt(rawLen, 10) : null,
    etag: res.headers.get("etag"),
    lastModified: res.headers.get("last-modified"),
  };
}

export async function deleteR2Object(storageKey: string): Promise<void> {
  const res = await signedR2Fetch("DELETE", storageKey);
  if (!res.ok && res.status !== 404) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 502,
      message: "Failed to delete object from Cloudflare R2 storage.",
    });
  }
}

/**
 * Verifies live Cloudflare R2 bucket connectivity using a signed HEAD bucket request.
 * Never exposes credentials in the returned report.
 */
export async function checkR2StorageHealth(): Promise<R2HealthReport> {
  const started = Date.now();
  const status = getR2ConfigStatus();
  if (!status.configured) {
    return {
      ok: false,
      configured: false,
      bucket: null,
      latencyMs: Date.now() - started,
      error: "R2_* environment variables are not configured.",
    };
  }

  try {
    const res = await signedR2Fetch("HEAD", null);
    if (res.ok) {
      return {
        ok: true,
        configured: true,
        bucket: status.bucket,
        latencyMs: Date.now() - started,
      };
    }
    return {
      ok: false,
      configured: true,
      bucket: status.bucket,
      latencyMs: Date.now() - started,
      error: `R2 bucket HEAD returned HTTP ${res.status}.`,
    };
  } catch {
    return {
      ok: false,
      configured: true,
      bucket: status.bucket,
      latencyMs: Date.now() - started,
      error: "Unable to reach Cloudflare R2 endpoint.",
    };
  }
}
