import { expect, test } from "@playwright/test";

test.describe("Phase 4 — Authentication, Access Control & Protected Routes (Production Build)", () => {
  test("unauthenticated requests to protected routes redirect to localized login", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/en/admin",
      "/en/admin/members",
      "/en/admin/committees",
      "/en/admin/leadership",
      "/en/admin/roles",
      "/en/admin/audit-logs",
      "/en/admin/settings",
      "/en/admin/recruitment",
      "/en/admin/points",
      "/en/admin/tasks",
      "/en/admin/events",
      "/en/admin/competitions",
      "/en/admin/announcements",
      "/en/admin/telegram",
      "/en/admin/cms",
      "/en/admin/modules/reports-analytics",
      "/en/workspace",
      "/en/workspace/points",
      "/en/workspace/tasks",
      "/en/workspace/competitions",
      "/en/workspace/notifications",
      "/en/account/security",
      "/ar/admin",
      "/ar/admin/members",
    ]) {
      await page.goto(protectedPath);
      const locale = protectedPath.startsWith("/ar") ? "ar" : "en";
      await expect(page).toHaveURL(new RegExp(`/${locale}/login\\?next=`));
    }
  });

  test("/api/auth/session returns 401 with Cache-Control: no-store when unauthenticated", async ({
    request,
  }) => {
    const res = await request.get("/api/auth/session");
    expect(res.status()).toBe(401);
    expect(res.headers()["cache-control"]).toContain("no-store");
    const body = await res.json();
    expect(body.authenticated).toBe(false);

    const invalidFileRes = await request.get("/api/files/not-a-uuid");
    expect(invalidFileRes.status()).toBe(400);
    const missingFileRes = await request.get("/api/files/00000000-0000-0000-0000-000000000000");
    expect([404, 503]).toContain(missingFileRes.status());
    expect(missingFileRes.headers()["cache-control"]).toContain("no-store");

    // Phase 12 security: webhook rejects missing secret (401); internal dispatch rejects unauthenticated (401/503)
    const whRes = await request.post("/api/webhooks/telegram", { data: { update_id: 1 } });
    expect([401, 500]).toContain(whRes.status());
    const cronRes = await request.get("/api/internal/telegram/dispatch");
    expect([401, 503]).toContain(cronRes.status());
  });

  test("public header Login button navigates to standalone Login page without public header/footer", async ({
    page,
  }) => {
    await page.goto("/en");
    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "Login", exact: true })).toBeVisible();
    await expect(header.getByRole("link", { name: "Join ROBO", exact: true })).toBeVisible();
    await header.getByRole("link", { name: "Login", exact: true }).click();
    await expect(page).toHaveURL(/\/en\/login$/);

    // Standalone (auth) layout must render ZERO public header and ZERO public footer
    await expect(page.locator("header")).toHaveCount(0);
    await expect(page.locator("footer")).toHaveCount(0);
    await expect(page.locator('img[src*="robo-logo.jpg"]')).toBeVisible();
    await expect(page.locator('img[src*="robo-hero-robot.jpg"]')).toBeVisible();

    // Check companion auth routes also exclude public header & footer
    for (const authPath of ["/en/activate", "/en/forgot-password", "/en/reset-password"]) {
      await page.goto(authPath);
      await expect(page.locator("header")).toHaveCount(0);
      await expect(page.locator("footer")).toHaveCount(0);
    }

    // Arabic public header shows تسجيل الدخول beside انضم إلى ROBO
    await page.goto("/ar");
    const arHeader = page.locator("header");
    await expect(arHeader.getByRole("link", { name: "تسجيل الدخول", exact: true })).toBeVisible();
    await expect(arHeader.getByRole("link", { name: "انضم إلى ROBO", exact: true })).toBeVisible();
  });

  test("EN & AR login pages render cleanly with password toggle and no public signup", async ({
    page,
  }) => {
    await page.goto("/en/login");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Sign In");

    const pwInput = page.locator("#login-password");
    await expect(pwInput).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(pwInput).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(pwInput).toHaveAttribute("type", "password");

    await expect(page.getByText(/does not offer open public registration/i)).toBeVisible();

    await page.goto("/ar/login");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("تسجيل الدخول");
  });

  test("forgot-password displays admin-assisted recovery workflow with no email dependency", async ({
    page,
  }) => {
    await page.goto("/en/forgot-password");
    await expect(page.getByText(/does not send automated recovery emails/i)).toBeVisible();
    await expect(page.locator("#forgot-username")).toBeVisible();
    await expect(page.getByRole("button", { name: /Submit Recovery Request/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Already received a reset link/i })).toBeVisible();
  });

  test("activate and reset-password pages pre-fill token query parameter", async ({ page }) => {
    await page.goto("/en/activate?token=sample-activation-token-12345678901234567890");
    await expect(page.locator("#activate-token")).toHaveValue(
      "sample-activation-token-12345678901234567890",
    );

    await page.goto("/en/reset-password?token=reset-token-12345678901234567890");
    await expect(page.locator("#reset-token")).toHaveValue("reset-token-12345678901234567890");
  });
});
