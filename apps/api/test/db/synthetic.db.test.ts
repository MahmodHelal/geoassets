import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { seedSynthetic } from "../../src/db/seed/synthetic.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";

/** T-24 — DEC-49, NFR-12, PS §11: deterministic synthetic data inside the Kingdom. */
const reason = await dbUnavailableReason("T-24 synthetic data");
const NOW = new Date("2026-12-15T09:00:00Z");

// The geography check in the boundary test is exact but slow (~25 ms a point).
describe.skipIf(Boolean(reason))("T-24 synthetic data generator", { timeout: 120_000 }, () => {
  let db: TestDb;
  const dirs: string[] = [];
  const photoDir = () => {
    const d = mkdtempSync(join(tmpdir(), "ga-syn-"));
    dirs.push(d);
    return d;
  };

  beforeEach(async () => {
    db ??= createTestDb();
    await resetTestDatabase(db);
  });
  afterAll(async () => {
    for (const d of dirs) rmSync(d, { recursive: true, force: true });
    await db?.destroy();
  });

  const snapshot = async () => {
    const { rows } = await sql<Record<string, unknown>>`
      SELECT a.number, a.name, a.name_search, c.name_en, a.status, a.notes, a.photo_type,
             a.registered_at, a.deleted_at IS NOT NULL AS deleted, a.create_request_id,
             round(ST_Y(a.location::geometry)::numeric, 6) AS lat,
             round(ST_X(a.location::geometry)::numeric, 6) AS lon
      FROM assets a JOIN categories c ON c.id = a.category_id ORDER BY a.number`.execute(db);
    const users = await db
      .selectFrom("users")
      .select(["username", "full_name", "role", "is_active"])
      .orderBy("username")
      .execute();
    const cats = await db
      .selectFrom("categories")
      .select(["name_ar", "name_en"])
      .orderBy("name_en")
      .execute();
    return { rows, users, cats };
  };

  test("counts as requested: 8 categories, 50 users with 3 admins, N assets", async () => {
    const summary = await seedSynthetic(db, {
      assets: 400,
      seed: 7,
      photoDir: photoDir(),
      now: NOW,
    });
    expect(summary.assets).toBe(400);
    expect(
      await db
        .selectFrom("assets")
        .select(sql<number>`count(*)::int`.as("n"))
        .executeTakeFirstOrThrow(),
    ).toEqual({ n: 400 });
    expect((await db.selectFrom("categories").selectAll().execute()).length).toBe(8);
    const users = await db.selectFrom("users").select(["role"]).execute();
    expect(users.length).toBe(50);
    expect(users.filter((u) => u.role === "admin").length).toBe(3);
  });

  test("same seed → same data; another seed → different data", async () => {
    await seedSynthetic(db, { assets: 300, seed: 42, photoDir: photoDir(), now: NOW });
    const first = await snapshot();
    await resetTestDatabase(db);
    await seedSynthetic(db, { assets: 300, seed: 42, photoDir: photoDir(), now: NOW });
    expect(await snapshot()).toEqual(first);
    await resetTestDatabase(db);
    await seedSynthetic(db, { assets: 300, seed: 43, photoDir: photoDir(), now: NOW });
    expect((await snapshot()).rows).not.toEqual(first.rows);
  });

  test("every point is inside the Kingdom boundary (ADR-006)", async () => {
    await seedSynthetic(db, { assets: 400, seed: 3, photoDir: photoDir(), now: NOW });
    const { rows } = await sql<{ outside: number }>`
      SELECT count(*)::int AS outside FROM assets a
      WHERE NOT EXISTS (SELECT 1 FROM boundary b WHERE b.name = 'kingdom' AND ST_Covers(b.geog, a.location))`.execute(
      db,
    );
    expect(rows[0]!.outside).toBe(0);
  });

  test("variety: statuses, deleted, photos on disk, names, notes, dates, nearby clusters", async () => {
    const dir = photoDir();
    await seedSynthetic(db, { assets: 600, seed: 11, photoDir: dir, now: NOW });
    const assets = await db.selectFrom("assets").selectAll().execute();
    expect(new Set(assets.map((a) => a.status))).toEqual(
      new Set(["good", "needs_maintenance", "out_of_service"]),
    );
    expect(assets.some((a) => a.deleted_at)).toBe(true);
    const withPhoto = assets.filter((a) => a.photo_key);
    expect(withPhoto.length).toBeGreaterThan(0);
    for (const a of withPhoto) expect(existsSync(join(dir, a.photo_key!))).toBe(true);
    expect(assets.some((a) => a.name.includes("ـ"))).toBe(true); // tatweel
    expect(assets.some((a) => /[\u064B-\u0652]/.test(a.name))).toBe(true); // diacritics
    expect(assets.some((a) => /[A-Za-z]/.test(a.name) && /[\u0600-\u06FF]/.test(a.name))).toBe(
      true,
    ); // mixed
    expect(assets.some((a) => a.notes?.length === 1000)).toBe(true);
    // registration dates over the 12 months before NOW, some within a minute of Riyadh midnight
    const times = assets.map((a) => new Date(a.registered_at).getTime());
    expect(Math.min(...times)).toBeGreaterThanOrEqual(NOW.getTime() - 366 * 86_400_000);
    expect(Math.max(...times)).toBeLessThanOrEqual(NOW.getTime());
    const nearMidnight = assets.filter((a) => {
      const d = new Date(a.registered_at); // Riyadh = UTC+3 → midnight is 21:00 UTC
      const m = (d.getUTCHours() * 60 + d.getUTCMinutes() + 180) % 1440;
      return m <= 1 || m >= 1438;
    });
    expect(nearMidnight.length).toBeGreaterThan(0);
    const { rows } = await sql<{ pairs: number }>`
      SELECT count(*)::int AS pairs FROM assets a JOIN assets b
        ON a.id < b.id AND a.category_id = b.category_id
       AND ST_DWithin(a.location, b.location, 15) AND ST_Distance(a.location, b.location) >= 5`.execute(
      db,
    );
    expect(rows[0]!.pairs).toBeGreaterThan(0);
  });

  test("refuses a database that already has categories or assets", async () => {
    await db.insertInto("categories").values({ name_ar: "حديقة", name_en: "Park" }).execute();
    await expect(
      seedSynthetic(db, { assets: 10, seed: 1, photoDir: photoDir(), now: NOW }),
    ).rejects.toThrow(/not empty/);
  });
});
