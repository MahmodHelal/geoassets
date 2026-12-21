import { createDb } from "./index.ts";
import { migrate } from "./migrate.ts";
import { seedE2E } from "./seed/e2e.ts";
import { createTestDb, resetTestDatabase } from "./seed/reset.ts";

const db = ["reset", "seed-e2e"].includes(process.argv[2] ?? "") ? createTestDb() : createDb();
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
    case "seed-e2e":
      await seedE2E(db);
      console.log("Test database reset with E2E accounts.");
      break;
    default:
      throw new Error("Expected migrate, reset or seed-e2e");
  }
} finally {
  await db.destroy();
}
