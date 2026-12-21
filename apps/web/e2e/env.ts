/** Local E2E stack: PostGIS test database (Docker), API on 8081, Vite on 5173 proxying /api. */
export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  "postgresql://postgres:geoassets_local@localhost:5432/geoassets_test";
export const API_PORT = 8081;
export const API_ORIGIN = `http://localhost:${API_PORT}`;
export const E2E_PASSWORD = "E2e-Local-Test-Pass-1"; // same test value as apps/api/src/db/seed/e2e.ts
