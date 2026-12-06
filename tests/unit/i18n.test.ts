import { describe, expect, it } from "vitest";
import { formatDate, formatNumber, getMessages, getTextDirection, isSupportedLocale } from "@/i18n";

describe("Internationalization readiness", () => {
  it("resolves text direction for Arabic (RTL) and English (LTR)", () => {
    expect(getTextDirection("en")).toBe("ltr");
    expect(getTextDirection("ar")).toBe("rtl");
    expect(isSupportedLocale("ar")).toBe(true);
    expect(isSupportedLocale("fr")).toBe(false);
  });

  it("provides matching top-level message catalogs for en and ar", () => {
    const en = getMessages("en");
    const ar = getMessages("ar");
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    expect(ar.app.name.length).toBeGreaterThan(0);
  });

  it("formats dates and numbers using Intl APIs", () => {
    const date = new Date("2026-01-15T00:00:00Z");
    expect(formatDate(date, "en")).toContain("2026");
    expect(formatNumber(12345, "en")).toBe("12,345");
    expect(formatNumber(12345, "ar").length).toBeGreaterThan(0);
  });
});
