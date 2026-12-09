import { describe, expect, it } from "vitest";
import { clientEnvSchema, parseServerEnv } from "@/config/env.schema";
import { GET as publicMediaGet } from "@/app/api/public-media/[...key]/route";
import {
  assertStorageVisibilityPolicy,
  assertValidStorageKey,
  generateSafeObjectKey,
  isPrivateStorageKey,
  isPublicStorageKey,
  sanitizeOriginalFilename,
  verifyFileMagicBytes,
} from "@/lib/storage/validation";
import r2PublicWorker from "../../workers/r2-public-proxy/src/index";

describe("ROBO Single-Bucket Cloudflare R2 Architecture (robo-storage)", () => {
  it("generates opaque keys under canonical public/ and private/ prefixes", () => {
    const fixedDate = new Date("2026-12-09T12:00:00Z");

    const pubUpload = generateSafeObjectKey("PUBLIC", "CMS_MEDIA", "image/png", fixedDate);
    expect(pubUpload).toMatch(/^public\/uploads\/2026\/12\/[0-9a-f-]+\.png$/);
    expect(isPublicStorageKey(pubUpload)).toBe(true);
    expect(isPrivateStorageKey(pubUpload)).toBe(false);

    const pubLeadership = generateSafeObjectKey(
      "PUBLIC",
      "CMS_MEDIA",
      "image/webp",
      fixedDate,
      "public/leadership",
    );
    expect(pubLeadership).toMatch(/^public\/leadership\/2026\/12\/[0-9a-f-]+\.webp$/);

    const pubCommittee = generateSafeObjectKey(
      "PUBLIC",
      "CMS_MEDIA",
      "image/jpeg",
      fixedDate,
      "public/committees",
    );
    expect(pubCommittee).toMatch(/^public\/committees\/2026\/12\/[0-9a-f-]+\.jpg$/);

    const privAvatar = generateSafeObjectKey("PRIVATE", "USER_AVATAR", "image/png", fixedDate);
    expect(privAvatar).toMatch(/^private\/members\/2026\/12\/[0-9a-f-]+\.png$/);
    expect(isPrivateStorageKey(privAvatar)).toBe(true);
    expect(isPublicStorageKey(privAvatar)).toBe(false);

    const privDoc = generateSafeObjectKey(
      "PRIVATE",
      "COMPETITION_SUBMISSION",
      "application/pdf",
      fixedDate,
    );
    expect(privDoc).toMatch(/^private\/documents\/2026\/12\/[0-9a-f-]+\.pdf$/);
  });

  it("blocks private-only modules from ever being uploaded as PUBLIC", () => {
    expect(() => assertStorageVisibilityPolicy("USER_AVATAR", "PUBLIC")).toThrow();
    expect(() => assertStorageVisibilityPolicy("COMPETITION_SUBMISSION", "PUBLIC")).toThrow();
    expect(() => assertStorageVisibilityPolicy("COMPETITION_RESULT_EVIDENCE", "PUBLIC")).toThrow();
    expect(() => assertStorageVisibilityPolicy("COMPETITION_STAGE_FILE", "PUBLIC")).toThrow();
  });

  it("rejects invalid object keys, path traversal, bucket listing, and cross-prefix access", () => {
    const badKeys = [
      "",
      "/",
      "public/",
      "private/",
      "public/uploads/",
      "../private/members/secret.png",
      "public/../../private/members/secret.png",
      "public\\uploads\\file.png",
      "public/uploads/file\x00.png",
      "unknown/uploads/file.png",
      "public//uploads/file.png",
    ];

    for (const key of badKeys) {
      expect(() => assertValidStorageKey(key)).toThrow();
    }

    expect(() => assertValidStorageKey("private/members/2026/12/a.png", "PUBLIC")).toThrow();
    expect(() => assertValidStorageKey("public/uploads/2026/12/a.png", "PRIVATE")).toThrow();
  });

  it("validates magic bytes strictly and rejects spoofed file signatures", () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const validPdf = Buffer.from("%PDF-1.7\n", "ascii");
    const fakePng = Buffer.from("<script>alert(1)</script>", "utf8");

    expect(verifyFileMagicBytes(validPng, "image/png")).toBe(true);
    expect(verifyFileMagicBytes(validJpeg, "image/jpeg")).toBe(true);
    expect(verifyFileMagicBytes(validPdf, "application/pdf")).toBe(true);
    expect(verifyFileMagicBytes(fakePng, "image/png")).toBe(false);
    expect(verifyFileMagicBytes(fakePng, "application/pdf")).toBe(false);
    expect(verifyFileMagicBytes(Buffer.alloc(0), "image/png")).toBe(false);
  });

  it("sanitizes user-supplied filenames to prevent traversal", () => {
    expect(sanitizeOriginalFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeOriginalFilename("..\\windows\\system32\\cmd.exe")).toBe("cmd.exe");
  });

  it("rejects private/ paths and listing on /api/public-media/[...key] with 403", async () => {
    const privRes = await publicMediaGet(new Request("https://robo.example.com/api/public-media"), {
      params: Promise.resolve({ key: ["private", "members", "2026", "12", "secret.png"] }),
    });
    expect(privRes.status).toBe(403);
    expect(privRes.headers.get("cache-control")).toBe("no-store");

    const listRes = await publicMediaGet(new Request("https://robo.example.com/api/public-media"), {
      params: Promise.resolve({ key: ["public"] }),
    });
    expect(listRes.status).toBe(403);

    const traversalRes = await publicMediaGet(
      new Request("https://robo.example.com/api/public-media"),
      {
        params: Promise.resolve({ key: ["public", "..", "private", "doc.pdf"] }),
      },
    );
    expect(traversalRes.status).toBe(403);
  });

  it("Cloudflare Worker serves ONLY public/ objects and rejects private/, listing, and writes", async () => {
    const fakeBucket = {
      async get(key: string) {
        if (key === "public/uploads/2026/12/logo.png") {
          return {
            body: new ReadableStream({
              start(controller) {
                controller.enqueue(new Uint8Array([0x89, 0x50, 0x4e, 0x47]));
                controller.close();
              },
            }),
            httpEtag: '"etag-1"',
            size: 4,
            writeHttpMetadata(headers: Headers) {
              headers.set("Content-Type", "image/png");
            },
          };
        }
        return null;
      },
      async head() {
        return null;
      },
    };

    const okRes = await r2PublicWorker.fetch(
      new Request("https://cdn.robo.example.com/public/uploads/2026/12/logo.png"),
      { R2_BUCKET: fakeBucket },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("image/png");
    expect(okRes.headers.get("cache-control")).toContain("public");

    const privRes = await r2PublicWorker.fetch(
      new Request("https://cdn.robo.example.com/private/members/2026/12/avatar.png"),
      { R2_BUCKET: fakeBucket },
    );
    expect(privRes.status).toBe(403);

    const rootRes = await r2PublicWorker.fetch(new Request("https://cdn.robo.example.com/"), {
      R2_BUCKET: fakeBucket,
    });
    expect(rootRes.status).toBe(403);

    const postRes = await r2PublicWorker.fetch(
      new Request("https://cdn.robo.example.com/public/uploads/2026/12/logo.png", {
        method: "POST",
      }),
      { R2_BUCKET: fakeBucket },
    );
    expect(postRes.status).toBe(405);
  });

  it("never exposes R2 credentials in client env schema and handles missing R2 config cleanly", () => {
    const clientKeys = Object.keys(clientEnvSchema.shape);
    expect(clientKeys.some((k) => k.includes("R2_"))).toBe(false);

    const parsed = parseServerEnv({
      NODE_ENV: "production",
      APP_URL: "https://robo.example.com",
      NEXT_PUBLIC_APP_URL: "https://robo.example.com",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/robo",
    });
    expect(parsed.R2_BUCKET_NAME).toBeUndefined();
    expect(parsed.R2_SECRET_ACCESS_KEY).toBeUndefined();
  });
});
