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
      "/en/admin/modules/recruitment",
      "/en/workspace",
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
