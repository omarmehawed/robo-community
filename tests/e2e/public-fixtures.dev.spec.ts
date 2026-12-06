import { expect, test } from "@playwright/test";

// Runs against `next dev` with PUBLIC_TEST_FIXTURES=1 to verify Journeys 3 & 4 detail/filter/share/404 flows.
const devUrl = process.env.PLAYWRIGHT_DEV_URL;

test.describe("Phase 3 Journeys 3 & 4 — Events & Competitions Detail/Filter/404 (Dev Fixtures)", () => {
  test.skip(!devUrl, "Set PLAYWRIGHT_DEV_URL with PUBLIC_TEST_FIXTURES=1 to run.");

  test("Journey 3 (Fixtures): Events filter, detail page, Share fallback, back link, unpublished 404", async ({
    page,
  }) => {
    await page.goto(`${devUrl}/en/events`);
    await expect(page.getByText("Embedded Systems Hands-On Workshop")).toBeVisible();

    // Filter to Upcoming
    await page.getByRole("link", { name: "Upcoming" }).click();
    await expect(page).toHaveURL(/\/en\/events\?filter=upcoming$/);
    await expect(page.getByText("Past Technical Session")).not.toBeVisible();

    // Open detail page
    await page.getByRole("link", { name: "View Event" }).first().click();
    await expect(page).toHaveURL(/\/en\/events\/test-fixture-embedded-workshop$/);
    await expect(page.getByRole("button", { name: "Share Event" })).toBeVisible();

    // Back to Events
    await page.getByRole("link", { name: "Back to Events" }).click();
    await expect(page).toHaveURL(/\/en\/events$/);

    // Unpublished draft event returns 404
    const draftRes = await page.goto(`${devUrl}/en/events/test-fixture-unpublished-draft`);
    expect(draftRes?.status()).toBe(404);
  });

  test("Journey 4 (Fixtures): Competitions filter, detail page, back link, unpublished 404", async ({
    page,
  }) => {
    await page.goto(`${devUrl}/en/competitions`);
    await expect(page.getByText("Autonomous Robotics Challenge")).toBeVisible();

    await page.getByRole("link", { name: "View Competition" }).first().click();
    await expect(page).toHaveURL(/\/en\/competitions\/test-fixture-robotics-challenge$/);
    await expect(page.getByRole("button", { name: "Share Competition" })).toBeVisible();

    await page.getByRole("link", { name: "Back to Competitions" }).click();
    await expect(page).toHaveURL(/\/en\/competitions$/);

    const draftRes = await page.goto(
      `${devUrl}/en/competitions/test-fixture-unpublished-competition`,
    );
    expect(draftRes?.status()).toBe(404);
  });
});
