import { expect, test } from "@playwright/test";

test.describe("Phase 1 Foundation E2E", () => {
  test("root route responds with 200, LTR/lang attributes, and baseline security headers", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response).not.toBeNull();
    expect(response?.status()).toBe(200);

    const headers = response?.headers() ?? {};
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-request-id"]).toBeTruthy();

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ROBO Ecosystem");
  });

  test("unknown route renders the custom 404 Not Found page", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Page not found");
  });

  test("internal design system showcase returns HTTP 404 in production", async ({ page }) => {
    const response = await page.goto("/design-system");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Page not found");
  });

  test("health API returns standardized JSON envelope and x-request-id", async ({ request }) => {
    const response = await request.get("/api/health");
    // 200 when database is reachable, 503 when database is not yet provisioned
    expect([200, 503]).toContain(response.status());
    expect(response.headers()["x-request-id"]).toBeTruthy();

    const body = (await response.json()) as {
      success: boolean;
      data: { status: string; checks: { application: string; database: { status: string } } };
    };
    expect(body.success).toBe(true);
    expect(body.data.checks.application).toBe("up");
    expect(["up", "down"]).toContain(body.data.checks.database.status);
  });
});
