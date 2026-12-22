import { defineConfig, devices } from "@playwright/test";
import { API_ORIGIN, API_PORT, E2E_DATABASE_URL } from "./e2e/env.ts";

/**
 * PS §12 E2E. Locally the installed Microsoft Edge is used (no browser download); CI installs
 * Chromium (T-25) and sets PW_CHANNEL=chromium. Phone 390×844 and desktop 1366×768.
 * PW_CHANNEL=chrome or moz-firefox runs the installed browser (DEC-58). Firefox runs the desktop
 * project only: Playwright has no phone emulation for it.
 * Map tiles come from a local blank tile server (PS §11, ADR-007), never from a provider.
 */
const channel = process.env.PW_CHANNEL ?? "msedge";
const isFirefox = channel === "moz-firefox";
const baseURL = "http://localhost:5173";
const TILE_PORT = 8099;

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL,
    channel: channel === "chromium" ? undefined : channel,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices[isFirefox ? "Desktop Firefox" : "Desktop Chrome"],
        viewport: { width: 1366, height: 768 },
        // An ungranted location is refused at once; otherwise Firefox waits on a prompt nobody answers.
        ...(isFirefox && {
          launchOptions: { firefoxUserPrefs: { "permissions.default.geo": 2 } },
        }),
      },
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
  ].slice(0, isFirefox ? 1 : 2),
  webServer: [
    {
      command: "node e2e/tile-server.ts",
      url: `http://127.0.0.1:${TILE_PORT}/`,
      env: { TILE_PORT: String(TILE_PORT) },
      reuseExistingServer: false,
      timeout: 30_000,
    },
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
      env: {
        GEOASSETS_API: API_ORIGIN,
        MAP_TILE_URL: `http://127.0.0.1:${TILE_PORT}/{z}/{x}/{y}.png`,
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
