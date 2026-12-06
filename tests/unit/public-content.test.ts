import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import {
  COMMITTEES,
  getCommitteeBySlug,
  getCommittees,
  getPublishedCompetitionBySlug,
  getPublishedCompetitions,
  getPublishedEventBySlug,
  getPublishedEvents,
  isTestFixturesEnabled,
} from "@/content/public";
import { buildLocalizedPath } from "@/i18n";

describe("Public website locale routing utilities", () => {
  it("preserves exact equivalent paths and query strings when switching locales", () => {
    expect(buildLocalizedPath("ar", "/en/committees")).toBe("/ar/committees");
    expect(buildLocalizedPath("en", "/ar/committees/core-tech")).toBe("/en/committees/core-tech");
    expect(buildLocalizedPath("ar", "/en/events/summit", "filter=upcoming")).toBe(
      "/ar/events/summit?filter=upcoming",
    );
    expect(buildLocalizedPath("ar", "/en")).toBe("/ar");
  });

  it("falls back to parent route when a dynamic record lacks a translation", () => {
    expect(
      buildLocalizedPath("ar", "/en/events/only-english", undefined, {
        hasTranslation: false,
        fallbackParentOnMissingTranslation: true,
      }),
    ).toBe("/ar/events");
  });
});

describe("Public content repository & Q2 production fixture isolation", () => {
  it("exposes all 7 official ROBO committees and resolves slugs accurately", () => {
    expect(COMMITTEES).toHaveLength(7);
    expect(getCommittees("technical")).toHaveLength(3);
    expect(getCommittees("operations")).toHaveLength(4);
    expect(getCommitteeBySlug("core-tech")?.abbreviation).toBe("Core Tech");
    expect(getCommitteeBySlug("non-existent-slug")).toBeUndefined();
  });

  it("NEVER exposes test fixtures in production even if PUBLIC_TEST_FIXTURES=1 is set", () => {
    const prodEnvWithFlag = { NODE_ENV: "production", PUBLIC_TEST_FIXTURES: "1" };
    expect(isTestFixturesEnabled(prodEnvWithFlag)).toBe(false);
    expect(getPublishedEvents("all", prodEnvWithFlag)).toEqual([]);
    expect(getPublishedCompetitions("all", prodEnvWithFlag)).toEqual([]);
    expect(
      getPublishedEventBySlug("test-fixture-embedded-workshop", prodEnvWithFlag),
    ).toBeUndefined();
  });

  it("loads published fixtures in non-production when PUBLIC_TEST_FIXTURES=1 and hides drafts", () => {
    const devEnv = { NODE_ENV: "development", PUBLIC_TEST_FIXTURES: "1" };
    expect(isTestFixturesEnabled(devEnv)).toBe(true);
    expect(getPublishedEvents("all", devEnv).length).toBeGreaterThanOrEqual(2);
    expect(getPublishedEvents("upcoming", devEnv).every((e) => e.status === "upcoming")).toBe(true);
    expect(getPublishedEvents("past", devEnv).every((e) => e.status === "completed")).toBe(true);

    // Unpublished drafts must NEVER be returned
    expect(getPublishedEventBySlug("test-fixture-unpublished-draft", devEnv)).toBeUndefined();
    expect(
      getPublishedCompetitionBySlug("test-fixture-unpublished-competition", devEnv),
    ).toBeUndefined();
  });

  it("generates sitemap excluding /design-system and unpublished items", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/en"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/ar/committees/core-tech"))).toBe(true);
    expect(urls.some((u) => u.includes("/design-system"))).toBe(false);
    expect(urls.some((u) => u.includes("unpublished"))).toBe(false);
  });
});
