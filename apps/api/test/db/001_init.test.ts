import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";

let db: ReturnType<typeof createTestDb>;

async function unavailableReason() {
  if (!process.env.DATABASE_URL) {
    if (process.env.CI) throw new Error("CI requires DATABASE_URL for the PostGIS tests");
    return "DATABASE_URL is unset. Set it to a local *_test database.";
  }
  db = createTestDb();
  try {
    await sql`SELECT 1`.execute(db);
  } catch (error) {
    await db.destroy();
    const code = (error as NodeJS.ErrnoException).code;
    if (
      process.env.CI ||
      !["ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH", "ETIMEDOUT"].includes(code ?? "")
    ) {
      throw error;
    }
    return `PostGIS is unreachable (${code}). Start it with docker compose up -d db.`;
  }
}

const reason = await unavailableReason();
if (reason) process.stderr.write(`Skipping T-02 integration tests: ${reason}\n`);

describe.skipIf(Boolean(reason))("T-02 001_init", () => {
  afterAll(() => db.destroy());

  beforeAll(async () => {
    await resetTestDatabase(db);
    await sql`INSERT INTO users (username, full_name, role, password_hash)
              VALUES ('Ali.Saleh', 'Test User', 'viewer', 'fixture')`.execute(db);
    await sql`INSERT INTO categories (name_ar, name_en) VALUES ('حديقة', 'Park')`.execute(db);
    await sql`INSERT INTO assets (name, name_search, category_id, status, location, deleted_at, create_request_id)
              SELECT 'Park', 'park', id, 'good', 'SRID=4326;POINT(46.7 24.7)', now(), gen_random_uuid()
              FROM categories WHERE name_en = 'Park'`.execute(db);
  });

  test("creates the §4 tables, sequence and WGS84 geography columns", async () => {
    const tables = await sql<{ table_name: string }>`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    `.execute(db);
    expect(tables.rows.map((row) => row.table_name)).toEqual(
      expect.arrayContaining([
        "users",
        "sessions",
        "login_failures",
        "categories",
        "assets",
        "boundary",
      ]),
    );
    const sequence = await sql`
      SELECT start_value FROM information_schema.sequences
      WHERE sequence_schema = 'public' AND sequence_name = 'asset_number_seq'
    `.execute(db);
    expect(sequence.rows).toEqual([{ start_value: "1" }]);
    const geography = await sql`
      SELECT f_table_name, f_geography_column, upper(type) AS type, srid FROM geography_columns
      WHERE f_table_schema = 'public' AND f_table_name IN ('assets', 'boundary')
      ORDER BY f_table_name
    `.execute(db);
    expect(geography.rows).toEqual([
      { f_table_name: "assets", f_geography_column: "location", type: "POINT", srid: 4326 },
      { f_table_name: "boundary", f_geography_column: "geog", type: "MULTIPOLYGON", srid: 4326 },
    ]);
  });

  test("defines the §4 user roles and asset statuses in order", async () => {
    const enums = await sql`
      SELECT typname, array_agg(enumlabel::text ORDER BY enumsortorder) AS labels
      FROM pg_type JOIN pg_enum ON enumtypid = pg_type.oid
      WHERE typnamespace = 'public'::regnamespace AND typname IN ('user_role', 'asset_status')
      GROUP BY typname ORDER BY typname
    `.execute(db);
    expect(enums.rows).toEqual([
      { typname: "asset_status", labels: ["good", "needs_maintenance", "out_of_service"] },
      { typname: "user_role", labels: ["admin", "viewer"] },
    ]);
  });

  test("creates the §4 indexes including both active-asset predicates", async () => {
    const indexes = await sql<{ indexname: string; indexdef: string }>`
      SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = 'public'
    `.execute(db);
    const definitions = Object.fromEntries(
      indexes.rows.map((row) => [row.indexname, row.indexdef]),
    );
    expect(definitions).toMatchObject({
      users_username_ci: expect.stringMatching(/UNIQUE INDEX .* ON public\.users .*lower\(/),
      sessions_user: expect.stringContaining("ON public.sessions USING btree (user_id)"),
      login_failures_user_time: expect.stringContaining(
        "ON public.login_failures USING btree (username_ci, failed_at)",
      ),
      assets_location_active: expect.stringContaining(
        "ON public.assets USING gist (location) WHERE (deleted_at IS NULL)",
      ),
      assets_filter_active: expect.stringContaining(
        "ON public.assets USING btree (category_id, status, registered_at) WHERE (deleted_at IS NULL)",
      ),
    });
  });

  test("creates the §4 primary, foreign, unique and check constraints", async () => {
    const constraints = await sql<{ conname: string; contype: string }>`
      SELECT conname, contype FROM pg_constraint
      WHERE connamespace = 'public'::regnamespace AND contype IN ('p', 'f', 'u', 'c')
    `.execute(db);
    expect(
      Object.fromEntries(constraints.rows.map((row) => [row.conname, row.contype])),
    ).toMatchObject({
      users_pkey: "p",
      users_username_check: "c",
      users_full_name_check: "c",
      sessions_pkey: "p",
      sessions_user_id_fkey: "f",
      login_failures_pkey: "p",
      categories_pkey: "p",
      categories_name_ar_key: "u",
      categories_name_en_key: "u",
      categories_name_ar_check: "c",
      categories_name_en_check: "c",
      assets_pkey: "p",
      assets_number_key: "u",
      assets_create_request_id_key: "u",
      assets_name_check: "c",
      assets_photo_type_check: "c",
      assets_category_id_fkey: "f",
      boundary_pkey: "p",
      boundary_name_key: "u",
    });
  });

  test("AC-02.9 BRL-23 rejects a username differing only in case", async () => {
    await expect(
      sql`INSERT INTO users (username, full_name, role, password_hash)
                     VALUES ('ali.saleh', 'Another User', 'admin', 'fixture')`.execute(db),
    ).rejects.toMatchObject({ code: "23505", constraint: "users_username_ci" });
  });

  test("AC-03.4 AC-07.3 BRL-16 refuses deletion of a category used only by a soft-deleted asset", async () => {
    await expect(
      sql`DELETE FROM categories WHERE name_en = 'Park'`.execute(db),
    ).rejects.toMatchObject({ code: "23503", constraint: "assets_category_id_fkey" });
  });
});
