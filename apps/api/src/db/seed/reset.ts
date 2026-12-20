import { sql, type Kysely } from "kysely";
import { createDb } from "../index.ts";
import { migrate } from "../migrate.ts";
import type { DB } from "../types.ts";

function requireTestName(name: string) {
  if (!name.endsWith("_test")) {
    throw new Error("Refusing to reset a database whose name does not end in _test");
  }
}

export function createTestDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  requireTestName(decodeURIComponent(new URL(url).pathname.slice(1)));
  return createDb(url);
}

export async function resetTestDatabase(db: Kysely<DB>) {
  // Check the server's actual database before any writes, including migrations.
  const { rows } = await sql<{ name: string }>`SELECT current_database() AS name`.execute(db);
  requireTestName(rows[0].name);
  await migrate(db);
  await db.transaction().execute(async (trx) => {
    await sql`TRUNCATE sessions, login_failures, users, assets, categories
              RESTART IDENTITY`.execute(trx);
    // The boundary is reference data loaded by migration 002 (ADR-006), so it is kept.
    // §4 uses a standalone sequence, so RESTART IDENTITY does not reset it.
    await sql`ALTER SEQUENCE asset_number_seq RESTART`.execute(trx);
  });
}
