import { expect, test } from "@playwright/test";

test.describe("Phase 3 Public Website — Core User Journeys (Production Build)", () => {
  test("Journey 1: Homepage -> Header -> About -> Home -> Committees", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/en");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Build What Comes Next.");

    // Header navigation to About
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "About" })
      .click();
    await expect(page).toHaveURL(/\/en\/about$/);
    await expect(page.getByRole("img", { name: "ROBO supplied brand logo" })).toBeVisible();

    // Return to Homepage via brand link
    await page.getByRole("link", { name: "ROBO Ecosystem — Home" }).first().click();
    await expect(page).toHaveURL(/\/en$/);

    // Navigate to Committees
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "Committees" })
      .click();
    await expect(page).toHaveURL(/\/en\/committees$/);
  });

  test("Journey 2: Committees filter -> Core Tech detail -> Back -> Invalid slug 404", async ({
    page,
  }) => {
    await page.goto("/en/committees");
    await page.getByRole("button", { name: "Technical (3)" }).click();
    await expect(page.getByRole("heading", { name: "Core Tech" })).toBeVisible();
    await page.getByRole("button", { name: "Reset filter" }).click();

    await page.locator('a[href="/en/committees/core-tech"]').first().click();
    await expect(page).toHaveURL(/\/en\/committees\/core-tech$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Core Tech");

    await page.getByRole("link", { name: "Back to Committees" }).first().click();
    await expect(page).toHaveURL(/\/en\/committees$/);

    const invalid = await page.goto("/en/committees/not-a-real-committee");
    expect(invalid?.status()).toBe(404);
  });

  test("Journeys 3 & 4 (Production Empty States & 404s): Events & Competitions never expose fixtures", async ({
    page,
  }) => {
    await page.goto("/en/events");
    await expect(page.getByText("No public events available")).toBeVisible();
    const invalidEvent = await page.goto("/en/events/test-fixture-embedded-workshop");
    expect(invalidEvent?.status()).toBe(404);

    await page.goto("/en/competitions");
    await expect(page.getByText("No published competitions right now")).toBeVisible();
    const invalidComp = await page.goto("/en/competitions/test-fixture-robotics-challenge");
    expect(invalidComp?.status()).toBe(404);
  });

  test("Journey 5: Language switching EN <-> AR preserves exact page path and switches dir", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/en/committees/core-tech");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await page.locator("header").getByTestId("language-switcher").first().click();
    await expect(page).toHaveURL(/\/ar\/committees\/core-tech$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    // Navigate to About in Arabic, then switch back to English preserving /about
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByRole("link", { name: "عن روبو" })
      .click();
    await expect(page).toHaveURL(/\/ar\/about$/);

    await page.locator("header").getByTestId("language-switcher").first().click();
    await expect(page).toHaveURL(/\/en\/about$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("Journey 6: Mobile navigation opens drawer, navigates, and closes automatically", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/en");
    await page.getByTestId("mobile-menu-toggle").click();

    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav).toBeVisible();
    await mobileNav.getByRole("link", { name: "Activities" }).click();

    await expect(page).toHaveURL(/\/en\/activities$/);
    await expect(mobileNav).not.toBeVisible();
  });

  test("Journey 7: Contact form client/server validation", async ({ page }) => {
    await page.goto("/en/contact");

    // Submit empty form -> validation errors shown
    await page.getByRole("button", { name: "Send Message" }).click();
    await expect(page.getByText("Please enter your full name")).toBeVisible();
    await expect(page.getByText("You must accept the Privacy Policy")).toBeVisible();

    // Submit invalid email -> email validation error shown
    await page.getByLabel("Full Name").fill("Omar Test");
    await page.getByLabel("Email Address").fill("not-an-email");
    await page.getByLabel("Subject").fill("Test Subject");
    await page.getByLabel("Message").fill("This is a valid length message for testing.");
    await page.getByRole("checkbox").click();
    await page.getByRole("button", { name: "Send Message" }).click();
    await expect(page.getByText("Please enter a valid email address.")).toBeVisible();
  });

  test("Journeys 8 & 9: Legal pages (Privacy/Terms) and Coming Soon pages (Projects/Learning)", async ({
    page,
  }) => {
    await page.goto("/en/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Privacy Policy");
    await page.goto("/ar/terms");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("شروط الاستخدام");

    await page.goto("/en/projects");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Something New Is Being Built.",
    );
    await expect(page.getByText("Coming Soon")).toBeVisible();

    await page.goto("/en/learning");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "A New Way to Learn Is Coming.",
    );
    await expect(page.getByText("Coming Soon")).toBeVisible();
  });

  for (const vp of [
    { name: "small-mobile", width: 375, height: 812 },
    { name: "large-mobile", width: 430, height: 932 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "laptop", width: 1366, height: 768 },
    { name: "desktop", width: 1440, height: 900 },
    { name: "large-desktop", width: 1920, height: 1080 },
  ]) {
    test(`Responsive zero horizontal overflow at ${vp.name} (${vp.width}x${vp.height}) in EN & AR`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ["/en", "/ar", "/en/committees", "/ar/contact"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(overflow, `Overflow detected on ${route} at ${vp.width}px`).toBe(false);
      }
    });
  }
});
