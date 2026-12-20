import { sql, type Kysely } from "kysely";
import { createTestDb } from "../../src/db/seed/reset.ts";
import type { DB } from "../../src/db/types.ts";

/** Same rule as the T-02 tests: skip locally without PostGIS, never in CI. */
export async function dbUnavailableReason(label: string): Promise<string | undefined> {
  if (!process.env.DATABASE_URL) {
    if (process.env.CI) throw new Error("CI requires DATABASE_URL for the PostGIS tests");
    return reasonText(label, "DATABASE_URL is unset");
  }
  const db = createTestDb();
  try {
    await sql`SELECT 1`.execute(db);
  } catch (error) {
    if (process.env.CI) throw error;
    return reasonText(label, `PostGIS is unreachable (${(error as NodeJS.ErrnoException).code})`);
  } finally {
    await db.destroy();
  }
}

function reasonText(label: string, why: string) {
  process.stderr.write(`Skipping ${label}: ${why}\n`);
  return why;
}

export type TestDb = Kysely<DB>;
