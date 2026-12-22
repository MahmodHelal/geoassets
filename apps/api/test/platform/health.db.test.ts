import { sql } from "kysely";
import { afterAll, describe, expect, test } from "vitest";
import { buildApp } from "../../src/app.ts";
import { createTestDb } from "../../src/db/seed/reset.ts";
import { testConfig } from "./helpers.ts";

async function unavailableReason() {
  if (!process.env.DATABASE_URL) {
    if (process.env.CI) throw new Error("CI requires DATABASE_URL for the PostGIS tests");
    return "DATABASE_URL is unset";
  }
  const db = createTestDb();
  try {
    await sql`SELECT 1`.execute(db);
  } catch (error) {
    if (process.env.CI) throw error;
    return `PostGIS is unreachable (${(error as NodeJS.ErrnoException).code})`;
  } finally {
    await db.destroy();
  }
}

const reason = await unavailableReason();
if (reason) process.stderr.write(`Skipping T-04 DB health test: ${reason}\n`);

describe.skipIf(Boolean(reason))("T-04 health with PostGIS", () => {
  let app: Awaited<ReturnType<typeof buildApp>> | undefined;
  afterAll(async () => app?.close());

  test("PS §13 health returns ok when the database answers", async () => {
    app = await buildApp(testConfig({ DATABASE_URL: process.env.DATABASE_URL ?? "" }));
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok", db: "ok" });
  });
});
