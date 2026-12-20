import { randomUUID } from "node:crypto";
import { mkdtempSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "kysely";
import sharp from "sharp";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import {
  createPhotoStore,
  reconcilePhotos,
  type PhotoStore,
} from "../../src/modules/files/photos.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { pointAtDistance } from "../support/geodesic.ts";
import { multipart, type PhotoPart } from "../support/multipart.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** T-11 — F-04 create asset: AC-04.1–04.9, AC-05.1–05.5, BRL-06–13, BRL-20, ADR-009, ADR-011, FD F-04. */
const reason = await dbUnavailableReason("T-11 create asset");
const MAX_PHOTO = 5_242_880;
const RIYADH = { latitude: 24.7136, longitude: 46.6753 };

describe.skipIf(Boolean(reason))("T-11 create asset", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let admin: string;
  let parks: string;
  let photoDir: string;
  let store: PhotoStore;

  async function start(photoStore?: PhotoStore) {
    await app?.close();
    app = await buildApp(testConfig({ LOG_LEVEL: "silent", PHOTO_DIR: photoDir }), {
      db,
      photoStore,
    });
  }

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
    store = createPhotoStore(photoDir);
    await start();
  });
  afterEach(() => rmSync(photoDir, { recursive: true, force: true }));
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  const valid = (extra: Record<string, unknown> = {}) => ({
    name: "حديقة الملك عبدالله",
    categoryId: parks,
    status: "good",
    ...RIYADH,
    ...extra,
  });
  const post = (data: unknown, opts: { key?: string | null; photo?: PhotoPart } = {}) => {
    const body = multipart(data, opts.photo);
    const key = opts.key === undefined ? randomUUID() : opts.key;
    return app.inject({
      method: "POST",
      url: "/api/assets",
      headers: {
        origin: ORIGIN,
        cookie: admin,
        "content-type": body.contentType,
        ...(key ? { "idempotency-key": key } : {}),
      },
      payload: body.payload,
    });
  };
  const count = async () =>
    Number(
      (
        await db
          .selectFrom("assets")
          .select(sql<string>`count(*)`.as("n"))
          .executeTakeFirstOrThrow()
      ).n,
    );
  const files = () => readdirSync(photoDir);
  const jpeg = async (
    opts: {
      width?: number;
      height?: number;
      exif?: Record<string, Record<string, string>>;
      orientation?: number;
    } = {},
  ) => {
    let img = sharp({
      create: {
        width: opts.width ?? 40,
        height: opts.height ?? 20,
        channels: 3,
        background: { r: 200, g: 30, b: 30 },
      },
    }).jpeg();
    if (opts.exif || opts.orientation)
      img = img.withMetadata({
        ...(opts.orientation ? { orientation: opts.orientation } : {}),
        ...(opts.exif ? { exif: opts.exif } : {}),
      });
    return img.toBuffer();
  };
  const png = () =>
    sharp({ create: { width: 30, height: 30, channels: 4, background: "#00ff0080" } })
      .png()
      .toBuffer();
  const padTo = (data: Buffer, size: number) =>
    Buffer.concat([data, Buffer.alloc(size - data.length)]); // bytes after the end marker are ignored by decoders

  test("AC-04.1 create without a photo → 201 with a new number, registration date and the PS §5.3 fields", async () => {
    const res = await post(valid({ notes: "بجوار البوابة الشمالية" }));
    expect(res.statusCode).toBe(201);
    const asset = res.json().asset;
    expect(Object.keys(asset).sort()).toEqual(
      [
        "categoryId",
        "hasPhoto",
        "id",
        "latitude",
        "longitude",
        "name",
        "notes",
        "number",
        "registeredAt",
        "status",
        "version",
      ].sort(),
    );
    expect(asset).toMatchObject({
      number: 1,
      ...RIYADH,
      hasPhoto: false,
      version: 1,
      status: "good",
      notes: "بجوار البوابة الشمالية",
    });
    expect(Date.now() - Date.parse(asset.registeredAt)).toBeLessThan(60_000);
    const second = await post(valid({ latitude: 21.5433, longitude: 39.1728 }));
    expect(second.json().asset.number).toBe(2);
    const row = await db
      .selectFrom("assets")
      .select("name_search")
      .where("id", "=", asset.id)
      .executeTakeFirstOrThrow();
    expect(row.name_search).not.toBe("");
  });

  test("AC-04.2 missing name, category, status and location → 422 naming each field; nothing saved", async () => {
    const res = await post({});
    expect(res.statusCode).toBe(422);
    const fields = res.json().errors.map((e: { field: string }) => e.field);
    for (const f of ["name", "categoryId", "status", "latitude", "longitude"])
      expect(fields).toContain(f);
    expect(await count()).toBe(0);
  });

  test("AC-04.3 name 100 / notes 1,000 accepted; 101 / 1,001 refused", async () => {
    expect((await post(valid({ name: "ن".repeat(100), notes: "م".repeat(1000) }))).statusCode).toBe(
      201,
    );
    expect(
      (await post(valid({ name: "ن".repeat(101), latitude: 21.5433, longitude: 39.1728 })))
        .statusCode,
    ).toBe(422);
    expect(
      (await post(valid({ notes: "م".repeat(1001), latitude: 21.5433, longitude: 39.1728 })))
        .statusCode,
    ).toBe(422);
  });

  test("AC-04.9 mixed Arabic and English text is kept as typed", async () => {
    const res = await post(valid({ name: "Park حديقة 7", notes: "Gate البوابة" }));
    expect(res.json().asset).toMatchObject({ name: "Park حديقة 7", notes: "Gate البوابة" });
  });

  test("AC-04.8 number and registration date cannot be supplied", async () => {
    expect((await post(valid({ number: 99 }))).statusCode).toBe(422);
    expect((await post(valid({ registeredAt: "2020-01-01T00:00:00Z" }))).statusCode).toBe(422);
  });

  test("an unknown category → 422 validation on categoryId", async () => {
    const res = await post(valid({ categoryId: randomUUID() }));
    expect(res.statusCode).toBe(422);
    expect(res.json().errors).toEqual([expect.objectContaining({ field: "categoryId" })]);
  });

  test("AC-04.5 / BRL-11 a location outside the Kingdom → 422 outside_boundary; nothing saved", async () => {
    const res = await post(valid({ latitude: 26.2285, longitude: 50.586 }));
    expect([res.statusCode, res.json().code]).toEqual([422, "outside_boundary"]);
    expect(await count()).toBe(0);
  });

  test("AC-04.6 / AC-05.1 / AC-05.5 nearby warning, then save with the acknowledged list", async () => {
    const first = (await post(valid())).json().asset;
    const p = pointAtDistance(RIYADH.latitude, RIYADH.longitude, 90, 5);
    const near = { latitude: Number(p.lat.toFixed(7)), longitude: Number(p.lon.toFixed(7)) };
    const warned = await post(valid({ ...near, name: "Second" }));
    expect([warned.statusCode, warned.json().code]).toEqual([409, "nearby_assets"]);
    expect(warned.json().nearby).toEqual([
      {
        id: first.id,
        number: 1,
        name: first.name,
        status: "good",
        distanceM: expect.closeTo(5, 2),
      },
    ]);
    expect(await count()).toBe(1);
    const saved = await post(valid({ ...near, name: "Second", acknowledgedNearbyIds: [first.id] }));
    expect(saved.statusCode).toBe(201);
    // a third one near both, acknowledging only the first → warned again (the second is new)
    const again = await post(valid({ ...near, name: "Third", acknowledgedNearbyIds: [first.id] }));
    expect([again.statusCode, again.json().nearby.length]).toEqual([409, 2]);
  });

  test("AC-04.7 / BRL-20 the same key twice → one asset, 201 then 200 with the same number", async () => {
    const key = randomUUID();
    const a = await post(valid(), { key });
    const b = await post(valid(), { key });
    expect([a.statusCode, b.statusCode]).toEqual([201, 200]);
    expect(b.json().asset.number).toBe(a.json().asset.number);
    expect(await count()).toBe(1);
  });

  test("AC-04.7 the same key in parallel → one asset, both answers carry it", async () => {
    const key = randomUUID();
    const [a, b] = await Promise.all([post(valid(), { key }), post(valid(), { key })]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 201]);
    expect(a.json().asset.id).toBe(b.json().asset.id);
    expect(await count()).toBe(1);
  });

  test("FD F-04 create → delete → replay the key → 410 asset_deleted without data", async () => {
    const key = randomUUID();
    const id = (await post(valid(), { key })).json().asset.id;
    await db.updateTable("assets").set({ deleted_at: new Date() }).where("id", "=", id).execute();
    const res = await post(valid(), { key });
    expect([res.statusCode, res.json().code]).toEqual([410, "asset_deleted"]);
    expect(res.json().asset).toBeUndefined();
  });

  test("BRL-20 a missing or malformed Idempotency-Key → 400", async () => {
    expect((await post(valid(), { key: null })).statusCode).toBe(400);
    expect((await post(valid(), { key: "not-a-uuid" })).statusCode).toBe(400);
    expect(await count()).toBe(0);
  });

  test("AC-04.4 a JPG of exactly 5,242,880 bytes is accepted; 5,242,881 → 413 photo_too_large", async () => {
    const base = await jpeg();
    const ok = await post(valid(), {
      photo: { data: padTo(base, MAX_PHOTO), filename: "a.jpg", contentType: "image/jpeg" },
    });
    expect(ok.statusCode).toBe(201);
    expect(ok.json().asset.hasPhoto).toBe(true);
    const big = await post(valid({ latitude: 21.5433, longitude: 39.1728 }), {
      photo: { data: padTo(base, MAX_PHOTO + 1), filename: "b.jpg", contentType: "image/jpeg" },
    });
    expect([big.statusCode, big.json().code]).toEqual([413, "photo_too_large"]);
    expect(await count()).toBe(1);
    expect(files()).toHaveLength(1);
  });

  test("ADR-011 type is decided by content: PNG named .jpg accepted as PNG; text named .jpg → 415 photo_type", async () => {
    const res = await post(valid(), {
      photo: { data: await png(), filename: "photo.jpg", contentType: "image/jpeg" },
    });
    expect(res.statusCode).toBe(201);
    const row = await db
      .selectFrom("assets")
      .select(["photo_type", "photo_key"])
      .executeTakeFirstOrThrow();
    expect(row.photo_type).toBe("image/png");
    expect(row.photo_key).toMatch(/^[0-9a-f-]{36}\.png$/);
    const text = await post(valid({ latitude: 21.5433, longitude: 39.1728 }), {
      photo: {
        data: Buffer.from("hello, not an image"),
        filename: "x.jpg",
        contentType: "image/jpeg",
      },
    });
    expect([text.statusCode, text.json().code]).toEqual([415, "photo_type"]);
    expect(files()).toHaveLength(1);
  });

  test("ADR-011 / DEC-83 EXIF GPS is removed and orientation 6 is applied (stored upright, no tag)", async () => {
    const input = await jpeg({
      width: 40,
      height: 20,
      orientation: 6,
      exif: { IFD3: { GPSLatitudeRef: "N", GPSLatitude: "24/1 42/1 49/1" } },
    });
    const inMeta = await sharp(input).metadata();
    expect(inMeta.orientation).toBe(6);
    expect(inMeta.exif).toBeDefined();
    const res = await post(valid(), {
      photo: { data: input, filename: "cam.jpg", contentType: "image/jpeg" },
    });
    expect(res.statusCode).toBe(201);
    const stored = await sharp(join(photoDir, files()[0]!)).metadata();
    expect([stored.width, stored.height]).toEqual([20, 40]);
    expect(stored.orientation).toBeUndefined();
    expect(stored.exif).toBeUndefined();
  });

  test("FD F-04 the photo file cannot be written → no row", async () => {
    await start({ ...store, write: async () => Promise.reject(new Error("disk full")) });
    const res = await post(valid(), {
      photo: { data: await jpeg(), filename: "a.jpg", contentType: "image/jpeg" },
    });
    expect(res.statusCode).toBe(500);
    expect(await count()).toBe(0);
  });

  test("FD F-04 the insert fails after the file was written → the new file is deleted", async () => {
    await sql`CREATE FUNCTION fail_insert() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'insert refused by test'; END $$`.execute(
      db,
    );
    await sql`CREATE TRIGGER fail_insert BEFORE INSERT ON assets FOR EACH ROW EXECUTE FUNCTION fail_insert()`.execute(
      db,
    );
    try {
      const res = await post(valid(), {
        photo: { data: await jpeg(), filename: "a.jpg", contentType: "image/jpeg" },
      });
      expect(res.statusCode).toBe(500);
      expect(files()).toEqual([]);
    } finally {
      await sql`DROP TRIGGER fail_insert ON assets; DROP FUNCTION fail_insert()`.execute(db);
    }
  });

  test("FD F-04 reconcile() removes an orphan older than one hour and keeps referenced and recent files", async () => {
    await post(valid(), {
      photo: { data: await jpeg(), filename: "a.jpg", contentType: "image/jpeg" },
    });
    const kept = files()[0]!;
    const old = new Date(Date.now() - 2 * 3_600_000);
    utimesSync(join(photoDir, kept), old, old);
    writeFileSync(join(photoDir, `${randomUUID()}.jpg`), "orphan");
    const orphan = files().find((f) => f !== kept)!;
    utimesSync(join(photoDir, orphan), old, old);
    const recent = `${randomUUID()}.png`;
    writeFileSync(join(photoDir, recent), "crash a moment ago");
    const removed = await reconcilePhotos(db, store);
    expect(removed).toEqual([orphan]);
    expect(files().sort()).toEqual([kept, recent].sort());
  });
});
