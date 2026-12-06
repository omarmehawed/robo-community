import { expect, test } from "@playwright/test";

test.describe("Phase 1–3 Foundation & Production Guards", () => {
  test("root / redirects with 307 to /en with LTR attributes and baseline security headers", async ({
    request,
    page,
  }) => {
    const raw = await request.get("/", { maxRedirects: 0 });
    expect(raw.status()).toBe(307);
    expect(raw.headers()["location"]).toMatch(/\/en$/);

    const response = await page.goto("/en");
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-request-id"]).toBeTruthy();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("unknown route renders custom 404 Not Found page with HTTP 404", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Page Not Found");
  });

  test("internal design system showcase returns HTTP 404 in production", async ({ page }) => {
    const response = await page.goto("/design-system");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Page Not Found");
  });

  test("health API returns standardized JSON envelope and x-request-id", async ({ request }) => {
    const response = await request.get("/api/health");
    expect([200, 503]).toContain(response.status());
    expect(response.headers()["x-request-id"]).toBeTruthy();

    const body = (await response.json()) as {
      success: boolean;
      data: { status: string; checks: { application: string; database: { status: string } } };
    };
    expect(body.success).toBe(true);
    expect(body.data.checks.application).toBe("up");
  });

  test("sitemap.xml and robots.txt are served cleanly and exclude /design-system", async ({
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Disallow: /design-system");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("/en/committees/core-tech");
    expect(xml).toContain("/ar/committees/core-tech");
    expect(xml).not.toContain("/design-system");
  });
});
