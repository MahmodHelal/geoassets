import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { multipart } from "../support/multipart.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** T-14 — F-12: AC-12.1–12.3, BRL-18 (PS §5.2, FD F-12). */
const reason = await dbUnavailableReason("T-14 dashboard");

describe.skipIf(Boolean(reason))("T-14 dashboard API", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let admin: string;
  let viewer: string;
  let parks: string;
  let schools: string;
  let empty: string;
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
        { name_ar: "مسجد", name_en: "Mosque" },
      ])
      .returning("id")
      .execute();
    [parks, schools, empty] = [cats[0]!.id, cats[1]!.id, cats[2]!.id];
    photoDir = mkdtempSync(join(tmpdir(), "geoassets-photos-"));
    await app?.close();
    app = await buildApp(testConfig({ LOG_LEVEL: "silent", PHOTO_DIR: photoDir }), { db });
  });
  afterEach(() => rmSync(photoDir, { recursive: true, force: true }));
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  const places = [
    { latitude: 24.7136, longitude: 46.6753 },
    { latitude: 21.5433, longitude: 39.1728 },
    { latitude: 26.4207, longitude: 50.0888 },
  ];
  const create = async (categoryId: string, status: string, i: number) => {
    const body = multipart({ name: `Asset ${i}`, categoryId, status, ...places[i]! });
    const res = await app.inject({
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
    expect(res.statusCode).toBe(201);
    return res.json().asset as { id: string };
  };
  const dashboard = async (cookie = viewer) => {
    const res = await app.inject({ method: "GET", url: "/api/dashboard", headers: { cookie } });
    expect(res.statusCode).toBe(200);
    const body = res.json() as {
      total: number;
      byCategory: { categoryId: string; count: number }[];
      byStatus: { status: string; count: number }[];
    };
    return {
      total: body.total,
      cat: Object.fromEntries(body.byCategory.map((c) => [c.categoryId, c.count])),
      status: Object.fromEntries(body.byStatus.map((s) => [s.status, s.count])),
      raw: body,
    };
  };
  const patch = (id: string, data: object) => {
    const body = multipart(data);
    return app.inject({
      method: "PATCH",
      url: `/api/assets/${id}`,
      headers: { origin: ORIGIN, cookie: admin, "content-type": body.contentType },
      payload: body.payload,
    });
  };

  test("AC-12.1 / AC-12.3 empty system: total 0, every category and status listed with 0; Viewer and Admin allowed", async () => {
    const d = await dashboard();
    expect(d.total).toBe(0);
    expect(d.cat).toEqual({ [parks]: 0, [schools]: 0, [empty]: 0 });
    expect(d.status).toEqual({ good: 0, needs_maintenance: 0, out_of_service: 0 });
    expect((await dashboard(admin)).total).toBe(0);
  });

  test("AC-12.2 counts follow create, status change, category change and delete", async () => {
    const a = await create(parks, "good", 0);
    await create(parks, "needs_maintenance", 1);
    const c = await create(schools, "good", 2);
    let d = await dashboard();
    expect([d.total, d.cat[parks], d.cat[schools], d.cat[empty]]).toEqual([3, 2, 1, 0]);
    expect(d.status).toEqual({ good: 2, needs_maintenance: 1, out_of_service: 0 });

    expect((await patch(a.id, { status: "out_of_service", version: 1 })).statusCode).toBe(200);
    expect((await patch(c.id, { categoryId: parks, version: 1 })).statusCode).toBe(200);
    d = await dashboard();
    expect([d.cat[parks], d.cat[schools]]).toEqual([3, 0]);
    expect(d.status).toEqual({ good: 1, needs_maintenance: 1, out_of_service: 1 });

    await app.inject({
      method: "DELETE",
      url: `/api/assets/${a.id}`,
      headers: { origin: ORIGIN, cookie: admin },
    });
    d = await dashboard();
    expect([d.total, d.cat[parks]]).toEqual([2, 2]);
    expect(d.status.out_of_service).toBe(0);
  });

  test("BRL-18 the totals agree: sum by category = sum by status = total = list total", async () => {
    await create(parks, "good", 0);
    await create(schools, "out_of_service", 1);
    const d = await dashboard();
    const sum = (xs: { count: number }[]) => xs.reduce((n, x) => n + x.count, 0);
    expect(sum(d.raw.byCategory)).toBe(d.total);
    expect(sum(d.raw.byStatus)).toBe(d.total);
    const list = await app.inject({
      method: "GET",
      url: "/api/assets",
      headers: { cookie: viewer },
    });
    expect(list.json().total).toBe(d.total);
  });
});
