import { randomUUID } from "node:crypto";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { pointAtDistance } from "../support/geodesic.ts";
import { multipart, type PhotoPart } from "../support/multipart.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** T-13 — F-06, F-07, F-05: AC-06.1–06.6, AC-07.1–07.4, AC-05.6–05.7; BRL-14, BRL-21; ADR-009; PS §5.3. */
const reason = await dbUnavailableReason("T-13 update and delete");
const RIYADH = { latitude: 24.7136, longitude: 46.6753 };
const JEDDAH = { latitude: 21.5433, longitude: 39.1728 };
const near = (metres: number) => {
  const p = pointAtDistance(RIYADH.latitude, RIYADH.longitude, 90, metres);
  return { latitude: Number(p.lat.toFixed(7)), longitude: Number(p.lon.toFixed(7)) };
};

type Asset = {
  id: string;
  number: number;
  version: number;
  registeredAt: string;
  hasPhoto: boolean;
  [k: string]: unknown;
};

describe.skipIf(Boolean(reason))("T-13 update and delete asset", () => {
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

  const send = (
    method: "POST" | "PATCH",
    url: string,
    data: unknown,
    photo?: PhotoPart,
    cookie = admin,
  ) => {
    const body = multipart(data, photo);
    return app.inject({
      method,
      url,
      headers: {
        origin: ORIGIN,
        cookie,
        "content-type": body.contentType,
        ...(method === "POST" ? { "idempotency-key": randomUUID() } : {}),
      },
      payload: body.payload,
    });
  };
  const create = async (extra: Record<string, unknown> = {}, photo?: PhotoPart): Promise<Asset> => {
    const res = await send(
      "POST",
      "/api/assets",
      { name: "حديقة الملك", categoryId: parks, status: "good", ...RIYADH, ...extra },
      photo,
    );
    expect(res.statusCode).toBe(201);
    return res.json().asset;
  };
  const patch = (id: string, data: unknown, photo?: PhotoPart, cookie = admin) =>
    send("PATCH", `/api/assets/${id}`, data, photo, cookie);
  const del = (id: string, cookie = admin) =>
    app.inject({ method: "DELETE", url: `/api/assets/${id}`, headers: { origin: ORIGIN, cookie } });
  const get = (id: string) =>
    app.inject({ method: "GET", url: `/api/assets/${id}`, headers: { cookie: viewer } });
  const jpg = async () => ({
    data: await sharp({ create: { width: 8, height: 8, channels: 3, background: "#aa0000" } })
      .jpeg()
      .toBuffer(),
    filename: "a.jpg",
    contentType: "image/jpeg",
  });
  const png = async () => ({
    data: await sharp({ create: { width: 8, height: 8, channels: 3, background: "#00aa00" } })
      .png()
      .toBuffer(),
    filename: "b.png",
    contentType: "image/png",
  });

  test("AC-06.1 name, status and notes change; version +1; shown in details and search", async () => {
    const a = await create({ notes: "قديم" });
    const res = await patch(a.id, {
      name: "حديقة الورود",
      status: "needs_maintenance",
      notes: "جديد",
      version: 1,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().asset).toMatchObject({
      name: "حديقة الورود",
      status: "needs_maintenance",
      notes: "جديد",
      version: 2,
    });
    expect((await get(a.id)).json()).toEqual(res.json().asset);
    const found = await app.inject({
      method: "GET",
      url: `/api/assets?q=${encodeURIComponent("الورود")}`,
      headers: { cookie: viewer },
    });
    expect(found.json().total).toBe(1);
  });

  test("PS §5.3 omitted fields stay; notes null clears; name null → 422", async () => {
    const a = await create({ notes: "ملاحظة" });
    const kept = await patch(a.id, { status: "out_of_service", version: 1 });
    expect(kept.json().asset).toMatchObject({ name: "حديقة الملك", notes: "ملاحظة", ...RIYADH });
    const cleared = await patch(a.id, { notes: null, version: 2 });
    expect(cleared.json().asset.notes).toBeNull();
    expect((await patch(a.id, { name: null, version: 3 })).statusCode).toBe(422);
    expect((await patch(a.id, { name: "ن".repeat(101), version: 3 })).statusCode).toBe(422);
  });

  test("PS §5.3 latitude alone → 422 location_incomplete; photo + removePhoto → 422 photo_conflict", async () => {
    const a = await create();
    const lat = await patch(a.id, { latitude: 24.7, version: 1 });
    expect([lat.statusCode, lat.json().code]).toEqual([422, "location_incomplete"]);
    const both = await patch(a.id, { removePhoto: true, version: 1 }, await jpg());
    expect([both.statusCode, both.json().code]).toEqual([422, "photo_conflict"]);
  });

  test("AC-06.3 / AC-04.8 number and registration date never change, even on a category change; they cannot be sent", async () => {
    const a = await create();
    const res = await patch(a.id, { categoryId: schools, version: 1 });
    expect(res.json().asset).toMatchObject({
      number: a.number,
      registeredAt: a.registeredAt,
      categoryId: schools,
    });
    expect((await patch(a.id, { number: 50, version: 2 })).statusCode).toBe(422);
    expect(
      (await patch(a.id, { registeredAt: "2020-01-01T00:00:00Z", version: 2 })).statusCode,
    ).toBe(422);
  });

  test("AC-06.5 / BRL-21 two edits from version 1: the second → 409 version_conflict with the current asset", async () => {
    const a = await create();
    expect((await patch(a.id, { name: "First", version: 1 })).statusCode).toBe(200);
    const second = await patch(a.id, { name: "Second", version: 1 });
    expect([second.statusCode, second.json().code]).toEqual([409, "version_conflict"]);
    expect(second.json().current).toMatchObject({ name: "First", version: 2 });
    expect((await get(a.id)).json().name).toBe("First");
  });

  test("AC-05.7 a name-only edit next to a same-category asset does not run the nearby check", async () => {
    const a = await create();
    const b = await create({ ...near(5), acknowledgedNearbyIds: [a.id] });
    expect((await patch(b.id, { name: "Renamed", version: 1 })).statusCode).toBe(200);
  });

  test("AC-05.6 moving within 10 m of another → 409 nearby (self never listed); acknowledged → 200", async () => {
    const a = await create();
    const b = await create({ ...JEDDAH });
    const moved = await patch(b.id, { ...near(4), version: 1 });
    expect([moved.statusCode, moved.json().code]).toEqual([409, "nearby_assets"]);
    expect(moved.json().nearby.map((n: { id: string }) => n.id)).toEqual([a.id]);
    const ok = await patch(b.id, { ...near(4), acknowledgedNearbyIds: [a.id], version: 1 });
    expect(ok.statusCode).toBe(200);
    // editing b again at its own place, without moving: no self warning
    expect(
      (
        await patch(b.id, {
          ...near(4),
          status: "out_of_service",
          acknowledgedNearbyIds: [a.id],
          version: 2,
        })
      ).statusCode,
    ).toBe(200);
  });

  test("AC-05.6 a category change runs the nearby check against the new category", async () => {
    const school = await create({ categoryId: schools });
    const park = await create({ ...near(3) }); // different category: no warning at creation
    const res = await patch(park.id, { categoryId: schools, version: 1 });
    expect([res.statusCode, res.json().nearby?.[0]?.id]).toEqual([409, school.id]);
  });

  test("AC-06.2 / BRL-11 moving outside the Kingdom → 422 outside_boundary; nothing changes", async () => {
    const a = await create();
    const res = await patch(a.id, { latitude: 26.2285, longitude: 50.586, version: 1 });
    expect([res.statusCode, res.json().code]).toEqual([422, "outside_boundary"]);
    expect((await get(a.id)).json()).toMatchObject({ ...RIYADH, version: 1 });
  });

  test("AC-06.1 photo replace deletes the old file after commit; remove clears it", async () => {
    const a = await create({}, await jpg());
    const first = readdirSync(photoDir);
    const replaced = await patch(a.id, { version: 1 }, await png());
    expect(replaced.statusCode).toBe(200);
    const after = readdirSync(photoDir);
    expect(after).toHaveLength(1);
    expect(after[0]).not.toBe(first[0]);
    expect(after[0]).toMatch(/\.png$/);
    const photo = await app.inject({
      method: "GET",
      url: `/api/assets/${a.id}/photo`,
      headers: { cookie: viewer },
    });
    expect(photo.headers["content-type"]).toBe("image/png");
    const removed = await patch(a.id, { removePhoto: true, version: 2 });
    expect(removed.json().asset.hasPhoto).toBe(false);
    expect(readdirSync(photoDir)).toEqual([]);
  });

  test("ADR-009 a stale version with a new photo → 409 and the new file is not kept", async () => {
    const a = await create({}, await jpg());
    await patch(a.id, { name: "x", version: 1 });
    const res = await patch(a.id, { version: 1 }, await png());
    expect(res.statusCode).toBe(409);
    expect(readdirSync(photoDir)).toHaveLength(1);
  });

  test("unknown or deleted asset → 404 on PATCH", async () => {
    expect((await patch(randomUUID(), { name: "x", version: 1 })).statusCode).toBe(404);
    const a = await create();
    await del(a.id);
    expect((await patch(a.id, { name: "x", version: 1 })).statusCode).toBe(404);
  });

  test("AC-07.1 / AC-07.2 delete: gone from details, list, search and nearby; second delete → 404; number not reused", async () => {
    const a = await create();
    expect((await del(a.id)).statusCode).toBe(204);
    expect((await del(a.id)).statusCode).toBe(404);
    expect((await get(a.id)).statusCode).toBe(404);
    const list = await app.inject({
      method: "GET",
      url: "/api/assets",
      headers: { cookie: viewer },
    });
    expect(list.json().total).toBe(0);
    const next = await create({ ...near(2) }); // no nearby warning: the deleted one is not counted
    expect(next.number).toBe(a.number + 1);
  });

  test("AC-07.3 the category of a deleted asset is still in use", async () => {
    const a = await create();
    await del(a.id);
    const res = await app.inject({
      method: "DELETE",
      url: `/api/categories/${parks}`,
      headers: { origin: ORIGIN, cookie: admin },
    });
    expect([res.statusCode, res.json().code]).toEqual([409, "category_in_use"]);
  });

  test("AC-06.6 / AC-07.4 a Viewer cannot edit or delete", async () => {
    const a = await create();
    expect((await patch(a.id, { name: "x", version: 1 }, undefined, viewer)).statusCode).toBe(403);
    expect((await del(a.id, viewer)).statusCode).toBe(403);
  });
});
