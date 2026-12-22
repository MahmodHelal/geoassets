/**
 * PS §12 "API collection" — runs the Postman collection next to this file with the installed
 * Postman CLI against a local API on its own *_test database (never the app's data).
 *
 *   npm run test:api-collection
 *
 * POSTMAN_CLI names the program when `postman` is not on the PATH (on Windows it must end in .exe).
 *
 * Nothing is sent to Postman (--no-report-events; no sign-in needed). Only the API this script
 * starts is stopped. Exit code 1 when a request or a check fails.
 */
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const API = join(ROOT, "apps/api");
const ORIGIN = "http://localhost:8092";
const DB_URL =
  process.env.COLLECTION_DATABASE_URL ??
  "postgresql://postgres:geoassets_local@localhost:5432/geoassets_collection_test";
const PASSWORD = "E2e-Local-Test-Pass-1"; // the seed-e2e test value; local *_test databases only

const url = new URL(DB_URL);
const name = decodeURIComponent(url.pathname.slice(1));
if (!/^\w+_test$/.test(name))
  throw new Error("COLLECTION_DATABASE_URL must name a *_test database");
url.pathname = "/postgres";
const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
await client.end();

const photos = mkdtempSync(join(os.tmpdir(), "ga-collection-photos-"));
const env = {
  ...process.env,
  DATABASE_URL: DB_URL,
  PORT: "8092",
  APP_ORIGIN: ORIGIN,
  PHOTO_DIR: photos,
  LOG_LEVEL: "warn",
};
execFileSync(process.execPath, ["src/db/cli.ts", "seed-e2e"], { cwd: API, env, stdio: "inherit" });
const api = spawn(process.execPath, ["src/server.ts"], { cwd: API, env, stdio: "inherit" });
let code = 1;
try {
  const until = Date.now() + 30_000;
  while (
    !(await fetch(`${ORIGIN}/api/health`).then(
      (r) => r.ok,
      () => false,
    ))
  ) {
    if (Date.now() > until || api.exitCode !== null) throw new Error("The API did not start");
    await new Promise((r) => setTimeout(r, 300));
  }
  const collection = "scripts/api-collection/geoassets.postman_collection.json";
  const vars = ["--env-var", `baseUrl=${ORIGIN}`, "--env-var", `password=${PASSWORD}`];
  const args = ["collection", "run", collection, ...vars, "--no-report-events"];
  const cli = spawnSync(process.env.POSTMAN_CLI ?? "postman", args, {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (cli.error) throw new Error(`Postman CLI did not start: ${cli.error.message}`);
  code = cli.status ?? 1;
} finally {
  api.kill();
  rmSync(photos, { recursive: true, force: true });
}
process.exitCode = code;
