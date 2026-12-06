import { expect, test } from "@playwright/test";

const devUrl = process.env.PLAYWRIGHT_DEV_URL;

test.describe("Design System Showcase (Dev Mode — Official Palette, RTL/LTR & Responsive)", () => {
  test.skip(!devUrl, "Set PLAYWRIGHT_DEV_URL to run dev showcase verification.");

  test("renders all 6 official ROBO hex codes, toggles LTR/RTL, and handles Dialog keyboard nav", async ({
    page,
  }) => {
    await page.goto(`${devUrl}/design-system`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Design System Showcase");

    // Verify all 6 mandatory official hex values are displayed
    for (const hex of ["#09264A", "#08BFE5", "#FFFFFF", "#F3F7FA", "#173B5D", "#DDF7FC"]) {
      await expect(page.getByText(hex, { exact: false }).first()).toBeVisible();
    }

    // Switch to Arabic RTL
    await page.getByTestId("toggle-direction").click();
    await expect(page.locator("#top")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("#top")).toHaveAttribute("lang", "ar");

    // Modal dialog opens and closes cleanly via Escape
    await page.getByRole("button", { name: "فتح نافذة حوارية" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
  });

  for (const vp of [
    { name: "mobile", width: 375, height: 812 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "desktop", width: 1280, height: 800 },
  ]) {
    test(`no horizontal overflow on ${vp.name} (${vp.width}px) in LTR and RTL`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${devUrl}/design-system`);

      const ltrOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(ltrOverflow).toBe(false);

      await page.getByTestId("toggle-direction").click();
      await expect(page.locator("#top")).toHaveAttribute("dir", "rtl");

      const rtlOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(rtlOverflow).toBe(false);
    });
  }
});
