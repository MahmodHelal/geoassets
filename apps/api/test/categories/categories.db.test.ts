import { randomUUID } from "node:crypto";
import { sql } from "kysely";
import { afterAll, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** T-08 — F-03 Categories API: AC-03.1–03.7, BRL-15, BRL-16 (PS §5.2, FD F-03). */
const reason = await dbUnavailableReason("T-08 categories API");

describe.skipIf(Boolean(reason))("T-08 categories API", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let admin: string;
  let viewer: string;

  beforeEach(async () => {
    await app?.close();
    db ??= createTestDb();
    await resetTestDatabase(db);
    admin = await sessionCookie(db, await seedUser(db, "Ali.Saleh", "admin"));
    viewer = await sessionCookie(db, await seedUser(db, "viewer.one", "viewer"));
    app = await buildApp(testConfig({ LOG_LEVEL: "silent" }), { db });
  });
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  const call = (
    method: "GET" | "POST" | "PATCH" | "DELETE",
    url: string,
    cookie: string,
    payload?: object,
  ) =>
    app.inject({
      method,
      url,
      headers: { origin: ORIGIN, cookie },
      ...(payload ? { payload } : {}),
    });
  const create = async (nameAr: string, nameEn: string) => {
    const res = await call("POST", "/api/categories", admin, { nameAr, nameEn });
    expect(res.statusCode).toBe(201);
    return res.json().category as { id: string; version: number };
  };
  const addAsset = async (categoryId: string, deleted = false) => {
    await db
      .insertInto("assets")
      .values({
        name: "Asset",
        name_search: "asset",
        category_id: categoryId,
        status: "good",
        location: sql`ST_GeogFromText('SRID=4326;POINT(46.7 24.7)')`,
        create_request_id: randomUUID(),
        ...(deleted ? { deleted_at: new Date() } : {}),
      })
      .execute();
  };

  test("AC-03.1 an Admin adds a category; any signed-in user sees it with counts", async () => {
    const res = await call("POST", "/api/categories", admin, {
      nameAr: "  حديقة  ",
      nameEn: " Park ",
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().category).toMatchObject({
      nameAr: "حديقة",
      nameEn: "Park",
      activeAssetCount: 0,
      inUse: false,
      version: 1,
    });
    const list = await call("GET", "/api/categories", viewer);
    expect(list.statusCode).toBe(200);
    expect(list.json()).toHaveLength(1);
    expect(Object.keys(list.json()[0]).sort()).toEqual([
      "activeAssetCount",
      "id",
      "inUse",
      "nameAr",
      "nameEn",
      "version",
    ]);
  });

  test("AC-03.2 a missing or blank name is refused", async () => {
    for (const body of [
      { nameAr: "حديقة" },
      { nameEn: "Park" },
      { nameAr: "   ", nameEn: "Park" },
      { nameAr: "حديقة", nameEn: "" },
    ]) {
      const res = await call("POST", "/api/categories", admin, body);
      expect(res.statusCode).toBe(422);
    }
  });

  test("DEC-87 each name: 100 characters accepted, 101 refused", async () => {
    expect(
      (
        await call("POST", "/api/categories", admin, {
          nameAr: "ح".repeat(100),
          nameEn: "P".repeat(100),
        })
      ).statusCode,
    ).toBe(201);
    expect(
      (await call("POST", "/api/categories", admin, { nameAr: "ب".repeat(101), nameEn: "Q" }))
        .statusCode,
    ).toBe(422);
    expect(
      (await call("POST", "/api/categories", admin, { nameAr: "ب", nameEn: "Q".repeat(101) }))
        .statusCode,
    ).toBe(422);
  });

  test("AC-03.3 an Arabic duplicate and an English duplicate are identified separately", async () => {
    await create("حديقة", "Park");
    const ar = await call("POST", "/api/categories", admin, {
      nameAr: " حديقة ",
      nameEn: "Garden",
    });
    expect([ar.statusCode, ar.json().code]).toEqual([409, "name_ar_taken"]);
    const en = await call("POST", "/api/categories", admin, { nameAr: "بستان", nameEn: "Park" });
    expect([en.statusCode, en.json().code]).toEqual([409, "name_en_taken"]);
    const both = await call("POST", "/api/categories", admin, { nameAr: "حديقة", nameEn: "Park" });
    expect(both.statusCode).toBe(409);
    expect(
      both
        .json()
        .errors.map((e: { field: string }) => e.field)
        .sort(),
    ).toEqual(["nameAr", "nameEn"]);
  });

  test('DEC-81 "حديقة" and "حديقه" are different Arabic names', async () => {
    await create("حديقة", "Park");
    await create("حديقه", "Garden");
  });

  test("AC-03.3 renaming into another category's name is refused; renaming itself (same names) is fine", async () => {
    await create("حديقة", "Park");
    const other = await create("مدرسة", "School");
    const res = await call("PATCH", `/api/categories/${other.id}`, admin, {
      nameAr: "حديقة",
      nameEn: "School",
      version: 1,
    });
    expect([res.statusCode, res.json().code]).toEqual([409, "name_ar_taken"]);
    const same = await call("PATCH", `/api/categories/${other.id}`, admin, {
      nameAr: "مدرسة",
      nameEn: "Schools",
      version: 1,
    });
    expect(same.statusCode).toBe(200);
    expect(same.json().category).toMatchObject({ nameEn: "Schools", version: 2 });
  });

  test("ADR-009 a stale version → 409 version_conflict; unknown id → 404", async () => {
    const c = await create("حديقة", "Park");
    await call("PATCH", `/api/categories/${c.id}`, admin, {
      nameAr: "حديقة",
      nameEn: "Parks",
      version: 1,
    });
    const stale = await call("PATCH", `/api/categories/${c.id}`, admin, {
      nameAr: "حديقة",
      nameEn: "Park2",
      version: 1,
    });
    expect([stale.statusCode, stale.json().code]).toEqual([409, "version_conflict"]);
    const missing = await call("PATCH", `/api/categories/${randomUUID()}`, admin, {
      nameAr: "س",
      nameEn: "S",
      version: 1,
    });
    expect(missing.statusCode).toBe(404);
    expect((await call("DELETE", `/api/categories/${randomUUID()}`, admin)).statusCode).toBe(404);
  });

  test("F-03 list counts active assets only; inUse also counts deleted ones", async () => {
    const used = await create("حديقة", "Park");
    const deletedOnly = await create("مدرسة", "School");
    await addAsset(used.id);
    await addAsset(used.id);
    await addAsset(used.id, true);
    await addAsset(deletedOnly.id, true);
    const list = (await call("GET", "/api/categories", viewer)).json() as {
      id: string;
      activeAssetCount: number;
      inUse: boolean;
    }[];
    expect(list.find((c) => c.id === used.id)).toMatchObject({ activeAssetCount: 2, inUse: true });
    expect(list.find((c) => c.id === deletedOnly.id)).toMatchObject({
      activeAssetCount: 0,
      inUse: true,
    });
  });

  test("AC-03.4 / BRL-16 a category used only by a deleted asset → 409 category_in_use", async () => {
    const c = await create("حديقة", "Park");
    await addAsset(c.id, true);
    const res = await call("DELETE", `/api/categories/${c.id}`, admin);
    expect([res.statusCode, res.json().code]).toEqual([409, "category_in_use"]);
  });

  test("AC-03.5 a category with no assets is deleted and no longer listed", async () => {
    const c = await create("حديقة", "Park");
    expect((await call("DELETE", `/api/categories/${c.id}`, admin)).statusCode).toBe(204);
    expect((await call("GET", "/api/categories", admin)).json()).toEqual([]);
  });
});
