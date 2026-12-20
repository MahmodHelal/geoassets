import type { Kysely } from "kysely";
import { Migrator } from "kysely/migration";
import * as init from "./migrations/001_init.ts";
import type { DB } from "./types.js";

export async function migrate(db: Kysely<DB>) {
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => ({ "001_init": init }) },
  });
  const { error, results } = await migrator.migrateToLatest();
  if (error) throw error;
  return results;
}
