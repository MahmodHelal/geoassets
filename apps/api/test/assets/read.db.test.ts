import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { normalizeArabic } from "@geoassets/shared";
import { sql } from "kysely";
import sharp from "sharp";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { multipart } from "../support/multipart.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** T-12 — F-08–F-11: AC-08.1, AC-09.1, AC-10.1–10.7, AC-11.1–11.2; BRL-14, BRL-17, BRL-24; ADR-010. */
const reason = await dbUnavailableReason("T-12 read assets");

describe.skipIf(Boolean(reason))("T-12 read assets", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let admin: string;
  let viewer: string;
  let parks: string;
  let schools: string;
  let photoDir: string;

  beforeEach(async () => {
    db ??= createTestDb();
    await resetTestDatabase(db);
    admin = await sessionCookie(db, await seedUser(db, "Ali.Saleh", "admin"));
    viewer = await sessionCookie(db, await seedUser(db, "viewer.one", "viewer"));
    const cats = await db
      .insertInto("categories")
      .values([
        { name_ar: "حديقة", name_en: "Park" },
        { name_ar: "مدرسة", name_en: "School" },
      ])
      .returning("id")
      .execute();
    [parks, schools] = [cats[0]!.id, cats[1]!.id];
    photoDir = mkdtempSync(join(tmpdir(), "geoassets-photos-"));
    await app?.close();
    app = await buildApp(testConfig({ LOG_LEVEL: "silent", PHOTO_DIR: photoDir }), { db });
  });
  afterEach(() => rmSync(photoDir, { recursive: true, force: true }));
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  /** Inserts directly, so number and registration time can be chosen. */
  async function seed(a: {
    name: string;
    number?: number;
    categoryId?: string;
    status?: "good" | "needs_maintenance" | "out_of_service";
    at?: string;
    deleted?: boolean;
  }) {
    const row = await db
      .insertInto("assets")
      .values({
        ...(a.number ? { number: String(a.number) } : {}),
        name: a.name,
        name_search: normalizeArabic(a.name),
        category_id: a.categoryId ?? parks,
        status: a.status ?? "good",
        location: sql`ST_SetSRID(ST_MakePoint(46.6753, 24.7136), 4326)::geography`,
        create_request_id: randomUUID(),
        ...(a.at ? { registered_at: new Date(a.at) } : {}),
        ...(a.deleted ? { deleted_at: new Date() } : {}),
      })
      .returning("id")
      .executeTakeFirstOrThrow();
    return row.id;
  }
  const list = async (query: string, cookie = viewer) => {
    const res = await app.inject({
      method: "GET",
      url: `/api/assets${query}`,
      headers: { cookie },
    });
    return res;
  };
  const names = async (query: string) =>
    ((await list(query)).json().items as { name: string }[]).map((i) => i.name).sort();

  test("AC-08.1 / AC-09.1 / BRL-17 the list returns total and summary items, newest number first; a Viewer may read", async () => {
    await seed({ name: "A", number: 1 });
    await seed({ name: "B", number: 2 });
    const res = await list("");
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(2);
    expect(body.items.map((i: { number: number }) => i.number)).toEqual([2, 1]);
    expect(Object.keys(body.items[0]).sort()).toEqual([
      "categoryId",
      "id",
      "latitude",
      "longitude",
      "name",
      "number",
      "registeredAt",
      "status",
    ]);
    expect(body.items[0]).toMatchObject({ latitude: 24.7136, longitude: 46.6753 });
  });

  test('AC-10.1 number contains-match: "105" finds 1050 and 105, not 150', async () => {
    await seed({ name: "x", number: 1050 });
    await seed({ name: "y", number: 105 });
    await seed({ name: "z", number: 150 });
    expect(await names("?q=105")).toEqual(["x", "y"]);
  });

  test.each([
    ["احمد", "حديقة أحمد"],
    ["مبنى", "مبني الإدارة"],
    ["حديقه", "حديقة"],
    ["إدارة", "مبني الإدارة"],
    ["park", "Central PARK"],
  ])("AC-10.3 / BRL-24 search %j finds %j", async (q, expected) => {
    for (const name of ["حديقة أحمد", "مبني الإدارة", "حديقة", "Central PARK", "مدرسة"])
      await seed({ name });
    expect(await names(`?q=${encodeURIComponent(q)}`)).toContain(expected);
    expect(await names(`?q=${encodeURIComponent(q)}`)).not.toContain("مدرسة");
  });

  test("ADR-010 % and _ are searched literally", async () => {
    await seed({ name: "100% complete" });
    await seed({ name: "a_b" });
    await seed({ name: "plain name" });
    expect(await names(`?q=${encodeURIComponent("%")}`)).toEqual(["100% complete"]);
    expect(await names("?q=_")).toEqual(["a_b"]);
  });

  test("AC-10.7 date range in Riyadh days: end day 23:59:59 included, next day 00:00 excluded; start bound inclusive", async () => {
    await seed({ name: "start-of-from", at: "2026-12-09T21:00:00Z" }); // 10 Dec 00:00 Riyadh
    await seed({ name: "before-from", at: "2026-12-09T20:59:59Z" }); // 9 Dec 23:59:59 Riyadh
    await seed({ name: "end-day-last-second", at: "2026-12-20T20:59:59Z" }); // 20 Dec 23:59:59 Riyadh
    await seed({ name: "next-day", at: "2026-12-20T21:00:00Z" }); // 21 Dec 00:00 Riyadh
    expect(await names("?from=2026-12-10&to=2026-12-20")).toEqual([
      "end-day-last-second",
      "start-of-from",
    ]);
    expect(await names("?from=2026-12-21")).toEqual(["next-day"]);
    expect(await names("?to=2026-12-09")).toEqual(["before-from"]);
  });

  test("AC-10.7 a start date after the end date → 422 invalid_date_range", async () => {
    const res = await list("?from=2026-12-21&to=2026-12-20");
    expect([res.statusCode, res.json().code]).toEqual([422, "invalid_date_range"]);
  });

  test("AC-10.2 category, status, search and dates combine", async () => {
    await seed({
      name: "حديقة الملك",
      categoryId: parks,
      status: "good",
      at: "2026-12-15T09:00:00Z",
    });
    await seed({
      name: "حديقة الورود",
      categoryId: parks,
      status: "out_of_service",
      at: "2026-12-15T09:00:00Z",
    });
    await seed({
      name: "حديقة المدرسة",
      categoryId: schools,
      status: "good",
      at: "2026-12-15T09:00:00Z",
    });
    await seed({
      name: "حديقة قديمة",
      categoryId: parks,
      status: "good",
      at: "2026-11-01T09:00:00Z",
    });
    expect(
      await names(
        `?q=${encodeURIComponent("حديقه")}&categoryId=${parks}&status=good&from=2026-12-01`,
      ),
    ).toEqual(["حديقة الملك"]);
  });

  test("AC-10.5 / BRL-14 a deleted asset is absent from the list and its details and photo are 404", async () => {
    const id = await seed({ name: "gone", deleted: true });
    await seed({ name: "kept" });
    expect(await names("")).toEqual(["kept"]);
    expect((await list("?q=gone")).json().total).toBe(0);
    expect(
      (await app.inject({ method: "GET", url: `/api/assets/${id}`, headers: { cookie: viewer } }))
        .statusCode,
    ).toBe(404);
    expect(
      (
        await app.inject({
          method: "GET",
          url: `/api/assets/${id}/photo`,
          headers: { cookie: viewer },
        })
      ).statusCode,
    ).toBe(404);
  });

  test("AC-11.1 / AC-11.2 details and photo for a Viewer; photo is private and not cached; no photo → 404", async () => {
    const jpg = await sharp({
      create: { width: 10, height: 10, channels: 3, background: "#123456" },
    })
      .jpeg()
      .toBuffer();
    const body = multipart(
      {
        name: "With photo",
        categoryId: parks,
        status: "needs_maintenance",
        latitude: 24.7136,
        longitude: 46.6753,
        notes: "ملاحظة",
      },
      { data: jpg, filename: "p.jpg", contentType: "image/jpeg" },
    );
    const created = await app.inject({
      method: "POST",
      url: "/api/assets",
      headers: {
        origin: ORIGIN,
        cookie: admin,
        "content-type": body.contentType,
        "idempotency-key": randomUUID(),
      },
      payload: body.payload,
    });
    const id = created.json().asset.id;
    const details = await app.inject({
      method: "GET",
      url: `/api/assets/${id}`,
      headers: { cookie: viewer },
    });
    expect(details.statusCode).toBe(200);
    expect(details.json()).toEqual(created.json().asset);
    const photo = await app.inject({
      method: "GET",
      url: `/api/assets/${id}/photo`,
      headers: { cookie: viewer },
    });
    expect(photo.statusCode).toBe(200);
    expect(photo.headers["content-type"]).toBe("image/jpeg");
    expect(photo.headers["cache-control"]).toBe("private, no-store");
    expect(photo.rawPayload.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    const noPhoto = await seed({ name: "no photo" });
    expect(
      (
        await app.inject({
          method: "GET",
          url: `/api/assets/${noPhoto}/photo`,
          headers: { cookie: viewer },
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await app.inject({
          method: "GET",
          url: `/api/assets/${randomUUID()}`,
          headers: { cookie: viewer },
        })
      ).statusCode,
    ).toBe(404);
  });

  test("AC-03.6 a category rename does not change asset numbers (details carry the category id)", async () => {
    const id = await seed({ name: "n", number: 7 });
    await db
      .updateTable("categories")
      .set({ name_en: "Parks", version: 2 })
      .where("id", "=", parks)
      .execute();
    const d = (
      await app.inject({ method: "GET", url: `/api/assets/${id}`, headers: { cookie: viewer } })
    ).json();
    expect(d).toMatchObject({ number: 7, categoryId: parks });
  });
});
