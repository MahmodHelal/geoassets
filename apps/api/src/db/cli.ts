import { createDb } from "./index.ts";
import { migrate } from "./migrate.ts";
import { createTestDb, resetTestDatabase } from "./seed/reset.ts";

const db = process.argv[2] === "reset" ? createTestDb() : createDb();
try {
  switch (process.argv[2]) {
    case "migrate": {
      const results = await migrate(db);
      for (const result of results ?? []) console.log(result.migrationName, result.status);
      console.log("Database is up to date.");
      break;
    }
    case "reset":
      await resetTestDatabase(db);
      console.log("Test database reset.");
      break;
    default:
      throw new Error("Expected migrate or reset");
  }
} finally {
  await db.destroy();
}
