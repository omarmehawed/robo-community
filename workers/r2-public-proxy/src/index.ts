/**
 * ROBO Ecosystem — Isolated Cloudflare Worker for Public-Only R2 Delivery
 *
 * Bound to the single private R2 bucket (`robo-storage`).
 * - Serves ONLY GET/HEAD requests under the `public/` prefix.
 * - Rejects `private/`, root `/`, bucket listing, path traversal, and non-GET/HEAD methods.
 * - Never exposes R2 credentials.
 */

interface R2ObjectBodyLike {
  body: ReadableStream;
  httpEtag: string;
  size: number;
  writeHttpMetadata(headers: Headers): void;
}

interface R2BucketLike {
  get(key: string): Promise<R2ObjectBodyLike | null>;
  head(
    key: string,
  ): Promise<{ httpEtag: string; size: number; writeHttpMetadata(headers: Headers): void } | null>;
}

interface WorkerEnv {
  R2_BUCKET: R2BucketLike;
}

const SAFE_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

function validatePublicKey(pathname: string): string | null {
  const key = pathname.replace(/^\/+/, "");
  if (!key || key.endsWith("/") || key.includes("..") || key.includes("\\") || key.includes("//")) {
    return null;
  }
  const segments = key.split("/");
  if (segments.length < 3 || segments[0] !== "public") {
    return null;
  }
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || !SAFE_SEGMENT_RE.test(seg)) {
      return null;
    }
  }
  return key;
}

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const url = new URL(request.url);
    const key = validatePublicKey(url.pathname);
    if (!key) {
      return new Response("Forbidden", {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (request.method === "HEAD") {
      const head = await env.R2_BUCKET.head(key);
      if (!head) return new Response("Not Found", { status: 404 });
      const headers = new Headers();
      head.writeHttpMetadata(headers);
      headers.set("ETag", head.httpEtag);
      headers.set("Content-Length", String(head.size));
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      return new Response(null, { status: 200, headers });
    }

    const object = await env.R2_BUCKET.get(key);
    if (!object) {
      return new Response("Not Found", { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("ETag", object.httpEtag);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    return new Response(object.body, { status: 200, headers });
  },
};

export default worker;
