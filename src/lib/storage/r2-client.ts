import "server-only";
import crypto from "node:crypto";
import { getServerEnv } from "@/config/env.server";
import { AppError } from "@/lib/errors";

export interface R2Status {
  configured: boolean;
  maxUploadBytes: number;
  publicBaseUrl: string | null;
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

/**
 * Signs an S3-compatible Cloudflare R2 HTTP request using AWS Signature Version 4.
 * Credentials remain strictly server-side and are never returned to clients.
 */
async function signedR2Fetch(
  method: "PUT" | "GET" | "DELETE",
  storageKey: string,
  options?: { body?: Buffer; contentType?: string },
): Promise<Response> {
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

  const url = new URL(`${creds.endpoint}/${creds.bucket}/${encodeS3Path(storageKey)}`);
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
