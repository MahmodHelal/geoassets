import { defineConfig, devices } from "@playwright/test";

/**
 * PS §12 E2E. Locally the installed Microsoft Edge is used (no browser download); CI installs
 * Chromium (T-23) and sets PW_CHANNEL=chromium. Phone 390×844 and desktop 1366×768.
 */
const channel = process.env.PW_CHANNEL ?? "msedge";
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:5173";

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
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
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npx vite --port 5173 --strictPort",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
