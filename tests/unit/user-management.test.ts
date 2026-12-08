import { describe, expect, it } from "vitest";
import { buildCsv, escapeCsvCell, sanitizeCsvValue } from "@/lib/csv";
import {
  assertStorageVisibilityPolicy,
  generateSafeObjectKey,
  verifyFileMagicBytes,
} from "@/lib/storage/validation";
import { parseUserAgentSummary } from "@/lib/user-agent";
import {
  DEFAULT_IN_APP_NOTIFICATION_PREFS,
  filterInAppNotificationsByPrefs,
  normalizeInAppNotificationPrefs,
} from "@/modules/account";

describe("CSV Formula Injection Protection", () => {
  it("prefixes dangerous leading characters with a single quote", () => {
    expect(sanitizeCsvValue("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvValue("+1+1")).toBe("'+1+1");
    expect(sanitizeCsvValue("-2+3")).toBe("'-2+3");
    expect(sanitizeCsvValue("@SUM(A1:A10)")).toBe("'@SUM(A1:A10)");
    expect(sanitizeCsvValue("\t=1+1")).toBe("'\t=1+1");
  });

  it("neutralizes formulas preceded by leading spaces", () => {
    expect(sanitizeCsvValue('   =HYPERLINK("http://evil.test")')).toBe(
      '\'   =HYPERLINK("http://evil.test")',
    );
    expect(sanitizeCsvValue("  @SUM(1,2)")).toBe("'  @SUM(1,2)");
  });

  it("strips control characters and quotes RFC-4180 cells properly", () => {
    expect(sanitizeCsvValue("hello\u0000world")).toBe("helloworld");
    expect(escapeCsvCell('Omar "Admin", ROBO')).toBe('"Omar ""Admin"", ROBO"');
    expect(escapeCsvCell("=1+1,2")).toBe('"\'=1+1,2"');
  });

  it("builds valid UTF-8 BOM CSV with CRLF line endings", () => {
    const csv = buildCsv(["Name", "Formula"], [["Omar", "=1+1"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toBe("\uFEFFName,Formula\r\nOmar,'=1+1\r\n");
  });
});

describe("Honest User-Agent Summarizer", () => {
  it("never fabricates browser or OS when userAgent is missing or unrecognized", () => {
    expect(parseUserAgentSummary(null)).toEqual({ browser: null, os: null, summary: null });
    expect(parseUserAgentSummary("")).toEqual({ browser: null, os: null, summary: null });
    expect(parseUserAgentSummary("   ")).toEqual({ browser: null, os: null, summary: null });
    expect(parseUserAgentSummary("CustomInternalBot/1.0")).toEqual({
      browser: null,
      os: null,
      summary: null,
    });
  });

  it("extracts real browser and OS when present", () => {
    const chromeLinux = parseUserAgentSummary(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    );
    expect(chromeLinux).toEqual({ browser: "Chrome", os: "Linux", summary: "Chrome on Linux" });

    const edgeWindows = parseUserAgentSummary(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
    );
    expect(edgeWindows).toEqual({
      browser: "Microsoft Edge",
      os: "Windows",
      summary: "Microsoft Edge on Windows",
    });
  });
});

describe("Real In-App Notification Preferences", () => {
  it("normalizes missing or partial preferences to safe defaults", () => {
    expect(normalizeInAppNotificationPrefs(null)).toEqual(DEFAULT_IN_APP_NOTIFICATION_PREFS);
    expect(
      normalizeInAppNotificationPrefs({
        inApp: { securityAlerts: false, taskAssignments: true },
      }),
    ).toEqual({
      ...DEFAULT_IN_APP_NOTIFICATION_PREFS,
      securityAlerts: false,
      taskAssignments: true,
    });
  });

  it("actively filters out disabled notification categories", () => {
    const prefs = normalizeInAppNotificationPrefs({
      inApp: { securityAlerts: false, pointsAwarded: true },
    });
    const feed = [
      { id: "1", category: "securityAlerts" as const },
      { id: "2", category: "pointsAwarded" as const },
      { id: "3", category: "taskAssignments" as const },
    ];
    const visible = filterInAppNotificationsByPrefs(feed, prefs);
    expect(visible.map((x) => x.id)).toEqual(["2", "3"]);
  });
});

describe("Private USER_AVATAR Storage Security Policy", () => {
  it("forbids storing USER_AVATAR with PUBLIC visibility", () => {
    expect(() => assertStorageVisibilityPolicy("USER_AVATAR", "PUBLIC")).toThrow();
    expect(() => assertStorageVisibilityPolicy("USER_AVATAR", "PRIVATE")).not.toThrow();
  });

  it("generates safe private object keys and verifies PNG/JPEG magic bytes", () => {
    const key = generateSafeObjectKey("PRIVATE", "USER_AVATAR", "image/png");
    expect(key.startsWith("private/user-avatar/")).toBe(true);
    expect(key.endsWith(".png")).toBe(true);

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const spoofedPng = Buffer.from("<svg>evil</svg>", "utf8");
    expect(verifyFileMagicBytes(validPng, "image/png")).toBe(true);
    expect(verifyFileMagicBytes(spoofedPng, "image/png")).toBe(false);
  });
});
