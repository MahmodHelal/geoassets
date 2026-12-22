import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { seedSynthetic } from "../../src/db/seed/synthetic.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { multipart } from "../support/multipart.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** Defects of the second Codex review (2026-12-23): B-54, B-63, B-64, B-65, B-69. */
const reason = await dbUnavailableReason("second review");

describe.skipIf(Boolean(reason))("second review: API", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let admin: string;
  let parks: string;
  let photoDir: string;

  beforeEach(async () => {
    db ??= createTestDb();
    await resetTestDatabase(db);
    admin = await sessionCookie(db, await seedUser(db, "Ali.Saleh", "admin"));
    parks = (
      await db
        .insertInto("categories")
        .values({ name_ar: "حديقة", name_en: "Park" })
        .returning("id")
        .executeTakeFirstOrThrow()
    ).id;
    photoDir = mkdtempSync(join(tmpdir(), "geoassets-photos-"));
    await app?.close();
    app = await buildApp(testConfig({ LOG_LEVEL: "silent", PHOTO_DIR: photoDir }), { db });
  });
  afterEach(async () => {
    rmSync(photoDir, { recursive: true, force: true });
  });
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  const headers = () => ({ origin: ORIGIN, cookie: admin });
  const asset = (i = 0) => ({
    name: `Asset ${i}`,
    name_search: `asset ${i}`,
    category_id: parks,
    status: "good" as const,
    location: sql<string>`ST_SetSRID(ST_MakePoint(46.7, 24.7), 4326)::geography`,
    create_request_id: randomUUID(),
  });

  test("B-54 a date in the year 0000 is a validation error", async () => {
    for (const q of ["from=0000-01-01", "to=0000-12-31"]) {
      const res = await app.inject({ url: `/api/assets?${q}`, headers: headers() });
      expect(res.statusCode).toBe(422);
    }
  });

  test("B-63 dashboard: both breakdowns agree while assets are being added", async () => {
    let stop = false;
    const writer = (async () => {
      for (let i = 0; !stop; i++) await db.insertInto("assets").values(asset(i)).execute();
    })();
    try {
      for (let i = 0; i < 150; i++) {
        const d = (await app.inject({ url: "/api/dashboard", headers: headers() })).json();
        const sum = (rows: { count: number }[]) => rows.reduce((n, r) => n + r.count, 0);
        expect(sum(d.byCategory)).toBe(d.total);
      }
    } finally {
      stop = true;
      await writer;
    }
  });

  test("B-64 a rename answers with its own result although the category is deleted right after", async () => {
    // Deletes the category as soon as the rename is committed, before the answer is built.
    const original = db.transaction.bind(db);
    const racing = new Proxy(db, {
      get(target, key) {
        if (key !== "transaction") {
          const value = Reflect.get(target, key) as unknown;
          return typeof value === "function" ? (value as () => unknown).bind(target) : value;
        }
        return () => ({
          execute: async (run: Parameters<ReturnType<typeof original>["execute"]>[0]) => {
            const result = await original().execute(run);
            await target.deleteFrom("categories").where("id", "=", parks).execute();
            return result;
          },
        });
      },
    });
    await app.close();
    app = await buildApp(testConfig({ LOG_LEVEL: "silent", PHOTO_DIR: photoDir }), { db: racing });
    const res = await app.inject({
      method: "PATCH",
      url: `/api/categories/${parks}`,
      headers: headers(),
      payload: { nameAr: "متنزه", nameEn: "Garden", version: 1 },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().category).toMatchObject({ nameEn: "Garden", version: 2 });
  });

  test("B-65 / AC-05.5 'Save anyway' works with 1,700 nearby assets", async () => {
    for (let i = 0; i < 1700; i += 850)
      await db
        .insertInto("assets")
        .values(Array.from({ length: 850 }, (_, k) => asset(i + k)))
        .execute();
    const send = (acknowledgedNearbyIds?: string[]) => {
      const body = multipart({
        name: "New",
        categoryId: parks,
        status: "good",
        latitude: 24.7,
        longitude: 46.7,
        acknowledgedNearbyIds,
      });
      return app.inject({
        method: "POST",
        url: "/api/assets",
        headers: {
          ...headers(),
          "idempotency-key": randomUUID(),
          "content-type": body.contentType,
        },
        payload: body.payload,
      });
    };
    const refused = await send();
    expect(refused.statusCode).toBe(409);
    const ids = (refused.json().nearby as { id: string }[]).map((n) => n.id);
    expect(ids).toHaveLength(1700);
    expect((await send(ids)).statusCode).toBe(201);
  });

  test("B-69 synthetic data is refused when one of its account names is taken", async () => {
    await db.deleteFrom("categories").execute();
    await seedUser(db, "syn.user01", "viewer");
    await expect(seedSynthetic(db, { assets: 10, seed: 1, photoDir })).rejects.toThrow(
      /syn\.user01/,
    );
    const { n } = await db
      .selectFrom("categories")
      .select(sql<number>`count(*)::int`.as("n"))
      .executeTakeFirstOrThrow();
    expect(n).toBe(0);
  });
});
