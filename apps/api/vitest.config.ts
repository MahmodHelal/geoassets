import { defineConfig } from "vitest/config";

// API integration tests share one PostGIS test database and reset it per file,
// so files run one after another (PS §12: truncate-and-seed per test file).
export default defineConfig({
  test: { fileParallelism: false, testTimeout: 20_000, hookTimeout: 20_000 },
});
