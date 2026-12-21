import { defineConfig, devices } from "@playwright/test";
import { API_ORIGIN, API_PORT, E2E_DATABASE_URL } from "./e2e/env.ts";

/**
 * PS §12 E2E. Locally the installed Microsoft Edge is used (no browser download); CI installs
 * Chromium (T-23) and sets PW_CHANNEL=chromium. Phone 390×844 and desktop 1366×768.
 */
const channel = process.env.PW_CHANNEL ?? "msedge";
const baseURL = "http://localhost:5173";

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL,
    channel: channel === "chromium" ? undefined : channel,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } },
    },
    {
      name: "phone",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: [
    {
      command: "npm run build --workspace @geoassets/shared && node src/server.ts",
      cwd: "../api",
      url: `${API_ORIGIN}/api/health`,
      env: {
        DATABASE_URL: E2E_DATABASE_URL,
        PORT: String(API_PORT),
        APP_ORIGIN: API_ORIGIN,
        PHOTO_DIR: "../../.e2e-photos",
        LOG_LEVEL: "warn",
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: "npx vite --port 5173 --strictPort",
      url: baseURL,
      env: { GEOASSETS_API: API_ORIGIN },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
