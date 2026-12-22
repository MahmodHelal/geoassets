import { randomUUID } from "node:crypto";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, afterEach, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { createPhotoStore, type PhotoStore } from "../../src/modules/files/photos.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { multipart, type PhotoPart } from "../support/multipart.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** B-34 and B-41 (Codex review 2026-12-22): races and failures at the moment of saving. */
const reason = await dbUnavailableReason("B-34 / B-41 save races");
const RIYADH = { latitude: 24.7136, longitude: 46.6753 };
const JEDDAH = { latitude: 21.5433, longitude: 39.1728 };

describe.skipIf(Boolean(reason))("B-34 / B-41 races and failures while saving", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let admin: string;
  let parks: string;
  let schools: string;
  let photoDir: string;
  let store: PhotoStore;
  let photo: PhotoPart;

  async function start(photoStore?: PhotoStore, useDb: TestDb = db) {
    await app?.close();
    app = await buildApp(testConfig({ LOG_LEVEL: "silent", PHOTO_DIR: photoDir }), {
      db: useDb,
      photoStore,
    });
  }

  beforeEach(async () => {
    db ??= createTestDb();
    await resetTestDatabase(db);
    admin = await sessionCookie(db, await seedUser(db, "Ali.Saleh", "admin"));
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
    store = createPhotoStore(photoDir);
    photo = {
      data: await sharp({ create: { width: 8, height: 8, channels: 3, background: "#aa0000" } })
        .jpeg()
        .toBuffer(),
      filename: "a.jpg",
      contentType: "image/jpeg",
    };
    await start();
  });
  afterEach(() => rmSync(photoDir, { recursive: true, force: true }));
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  const send = (method: "POST" | "PATCH", url: string, data: unknown, file?: PhotoPart) => {
    const body = multipart(data, file);
    return app.inject({
      method,
      url,
      headers: {
        origin: ORIGIN,
        cookie: admin,
        "content-type": body.contentType,
        ...(method === "POST" ? { "idempotency-key": randomUUID() } : {}),
      },
      payload: body.payload,
    });
  };
  const post = (extra: Record<string, unknown> = {}, file?: PhotoPart) =>
    send(
      "POST",
      "/api/assets",
      { name: "حديقة الملك", categoryId: parks, status: "good", ...RIYADH, ...extra },
      file,
    );
  const patch = (id: string, data: unknown, file?: PhotoPart) =>
    send("PATCH", `/api/assets/${id}`, data, file);
  const create = async (extra: Record<string, unknown> = {}, file?: PhotoPart) => {
    const res = await post(extra, file);
    expect(res.statusCode).toBe(201);
    return res.json().asset as { id: string; version: number };
  };
  const row = (id: string) =>
    db.selectFrom("assets").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
  const getPhoto = (id: string) =>
    app.inject({ method: "GET", url: `/api/assets/${id}/photo`, headers: { cookie: admin } });

  /** Both requests pass the first nearby check, then go on together. */
  function meetingStore(parties: number): PhotoStore {
    let waiting = 0;
    let open = () => {};
    const gate = new Promise<void>((resolve) => (open = resolve));
    return {
      ...store,
      write: async (p) => {
        if (++waiting === parties) open();
        await gate;
        return store.write(p);
      },
    };
  }

  test("B-34 / BRL-12 two people register at the same point at once: one is saved, one is warned", async () => {
    await start(meetingStore(2));
    const both = await Promise.all([post({ name: "أ" }, photo), post({ name: "ب" }, photo)]);
    expect(both.map((r) => r.statusCode).sort()).toEqual([201, 409]);
    const warned = both.find((r) => r.statusCode === 409)!;
    expect(warned.json().code).toBe("nearby_assets");
    expect(warned.json().nearby).toHaveLength(1);
    expect(readdirSync(photoDir)).toHaveLength(1); // the refused request leaves no file
  });

  test("B-34 / AC-05.6 two assets moved to the same point at once: one is saved, one is warned", async () => {
    const a = await create();
    const b = await create({ ...JEDDAH });
    await start(meetingStore(2));
    const to = { latitude: 25.5, longitude: 45.5, version: 1 };
    const both = await Promise.all([patch(a.id, to, photo), patch(b.id, to, photo)]);
    expect(both.map((r) => r.statusCode).sort()).toEqual([200, 409]);
  });

  /** A database whose next commit succeeds while the answer is lost. */
  const losingAnswers = () =>
    new Proxy(db, {
      get(target, prop) {
        if (prop === "transaction")
          return () => ({
            execute: async (work: Parameters<ReturnType<TestDb["transaction"]>["execute"]>[0]) => {
              await target.transaction().execute(work);
              throw new Error("Connection terminated unexpectedly");
            },
          });
        const value = Reflect.get(target, prop, target) as unknown;
        return typeof value === "function" ? (value.bind(target) as unknown) : value;
      },
    });

  test("B-41 the commit succeeded but its answer was lost: the saved photo is kept", async () => {
    const a = await create({}, photo);
    await start(undefined, losingAnswers());
    expect((await patch(a.id, { version: 1 }, photo)).statusCode).toBe(500);
    expect((await post({ ...JEDDAH }, photo)).statusCode).toBe(500);
    await start();
    const rows = await db.selectFrom("assets").select(["id", "version"]).execute();
    expect(rows).toHaveLength(2);
    for (const r of rows) expect((await getPhoto(r.id)).statusCode).toBe(200);
  });

  test("B-41 the old photo cannot be deleted after the commit: the edit still succeeds", async () => {
    const a = await create({}, photo);
    await start({ ...store, remove: () => Promise.reject(new Error("EIO")) });
    const res = await patch(a.id, { version: 1, name: "بعد" }, photo);
    expect(res.statusCode).toBe(200);
    expect(res.json().asset).toMatchObject({ name: "بعد", version: 2 });
  });

  test("B-41 the answer carries this edit, not the next user's", async () => {
    const a = await create({}, photo);
    let second: Promise<unknown> | undefined;
    await start({
      ...store,
      remove: async (key) => {
        second ??= Promise.resolve(patch(a.id, { version: 2, name: "الثاني" }));
        await second;
        return store.remove(key);
      },
    });
    const res = await patch(a.id, { version: 1, name: "الأول" }, photo);
    expect(res.json().asset).toMatchObject({ name: "الأول", version: 2 });
    expect(await row(a.id)).toMatchObject({ name: "الثاني", version: 3 });
  });

  test("B-41 the category is deleted during the save → 422 on categoryId, nothing saved", async () => {
    const a = await create();
    const deleteSchools = {
      ...store,
      write: async (p: Parameters<PhotoStore["write"]>[0]) => {
        await db.deleteFrom("categories").where("id", "=", schools).execute();
        return store.write(p);
      },
    };
    await start(deleteSchools);
    const edit = await patch(a.id, { version: 1, categoryId: schools }, photo);
    expect([edit.statusCode, edit.json().errors]).toEqual([
      422,
      [{ field: "categoryId", code: "not_found" }],
    ]);
    expect(await row(a.id)).toMatchObject({ version: 1, category_id: parks });
    schools = (
      await db
        .insertInto("categories")
        .values({ name_ar: "مدرسة", name_en: "School" })
        .returning("id")
        .executeTakeFirstOrThrow()
    ).id;
    const created = await post({ ...JEDDAH, categoryId: schools }, photo);
    expect([created.statusCode, created.json().errors]).toEqual([
      422,
      [{ field: "categoryId", code: "not_found" }],
    ]);
    expect(readdirSync(photoDir)).toEqual([]);
  });

  test("B-41 the photo is replaced or removed while it is being read → the new photo, or 404", async () => {
    const a = await create({}, photo);
    let change: Record<string, unknown> | undefined;
    let withPhoto: PhotoPart | undefined;
    await start({
      ...store,
      read: async (key) => {
        if (change) {
          const data = change;
          change = undefined;
          expect((await patch(a.id, data, withPhoto)).statusCode).toBe(200);
        }
        return store.read(key);
      },
    });
    change = { version: 1 };
    withPhoto = photo;
    expect((await getPhoto(a.id)).statusCode).toBe(200);
    change = { version: 2, removePhoto: true };
    withPhoto = undefined;
    expect((await getPhoto(a.id)).statusCode).toBe(404);
  });
});
