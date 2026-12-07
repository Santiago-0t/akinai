import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const PORT = 5199;
/** E2E_BASE_URL runs the suite against a deployment (e.g. the Docker container on :8088). */
const externo = process.env.E2E_BASE_URL;
const baseURL = externo ?? `http://localhost:${PORT}`;

/**
 * Browser: PW_CHROMIUM_PATH if set, else the system Brave when present, else
 * Playwright's own Chromium (`npx playwright install chromium`, e.g. in CI).
 */
const executablePath =
  process.env.PW_CHROMIUM_PATH ?? (existsSync("/usr/bin/brave") ? "/usr/bin/brave" : undefined);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    locale: "es-CO",
    timezoneId: "America/Bogota",
    trace: "retain-on-failure",
    launchOptions: { executablePath },
  },
  projects: [
    {
      name: "desktop",
      testIgnore: /\.mobile\.spec\.ts$/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } },
    },
    {
      name: "mobile",
      testMatch: /\.mobile\.spec\.ts$/,
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: externo
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
      },
});
