import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const api = process.env.GEOASSETS_API ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  // PS §13: the tile settings keep their documented names; only these two reach the browser.
  // The bundle drops licence comments, so the build writes them to dist/.vite/license.md (THIRD_PARTY_NOTICES.md).
  build: { license: true },
  envPrefix: ["VITE_", "MAP_TILE_URL", "MAP_TILE_ATTRIBUTION"],
  server: {
    // Dev only: the API checks Origin against APP_ORIGIN, so the proxy presents the API's own origin.
    proxy: { "/api": { target: api, headers: { origin: api } } },
  },
  test: { include: ["test/**/*.test.{ts,tsx}"] },
});
