import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  ...(process.env.PLAYWRIGHT_DEV_URL
    ? {}
    : {
        webServer: {
          command: `pnpm exec next start -H 127.0.0.1 -p ${port}`,
          url: baseURL,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
          env: {
            NODE_ENV: "production",
            APP_URL: baseURL,
            NEXT_PUBLIC_APP_URL: baseURL,
            DATABASE_URL:
              process.env.TEST_DATABASE_URL ??
              process.env.DATABASE_URL ??
              "postgresql://robo_app:placeholder@127.0.0.1:5432/robo_test",
          },
        },
      }),
});
