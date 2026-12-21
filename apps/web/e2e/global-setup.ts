import { execFileSync } from "node:child_process";
import { E2E_DATABASE_URL } from "./env.ts";

/** Resets the *_test database and seeds the E2E accounts before the run. */
export default function globalSetup() {
  execFileSync(process.execPath, ["src/db/cli.ts", "seed-e2e"], {
    cwd: "../api",
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    stdio: "inherit",
  });
}
