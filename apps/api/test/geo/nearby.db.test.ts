import { randomUUID } from "node:crypto";
import { sql } from "kysely";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { findNearby } from "../../src/modules/geo/nearby.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { distanceBetween, pointAtDistance } from "../support/geodesic.ts";

/** T-10 — F-05 nearby check: BRL-12, BRL-13, AC-05.1–05.8, ADR-005. Oracle: GeographicLib. */
const reason = await dbUnavailableReason("T-10 nearby");

const regions = [
  { name: "Riyadh", lat: 24.7136, lon: 46.6753, bearing: 0 },
  { name: "Jeddah coast", lat: 21.5433, lon: 39.1728, bearing: 270 },
  { name: "Tabuk (north)", lat: 28.3838, lon: 36.555, bearing: 45 },
  { name: "Jazan (south)", lat: 16.8892, lon: 42.5511, bearing: 135 },
  { name: "Eastern Province (Dammam)", lat: 26.4207, lon: 50.0888, bearing: 200 },
];
export const distanceTable: string[] = [];

describe.skipIf(Boolean(reason))("T-10 nearby query", () => {
  let db: TestDb;
  let parks: string;
  let schools: string;

  const addAsset = async (categoryId: string, lat: number, lon: number, deleted = false) =>
    (
      await db
        .insertInto("assets")
        .values({
          name: "Asset",
          name_search: "asset",
          category_id: categoryId,
          status: "good",
          location: sql`ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography`,
          create_request_id: randomUUID(),
          ...(deleted ? { deleted_at: new Date() } : {}),
        })
        .returning("id")
        .executeTakeFirstOrThrow()
    ).id;

  beforeAll(async () => {
    db = createTestDb();
  });
  beforeEach(async () => {
    await resetTestDatabase(db);
    const ids = await db
      .insertInto("categories")
      .values([
        { name_ar: "حديقة", name_en: "Park" },
        { name_ar: "مدرسة", name_en: "School" },
      ])
      .returning("id")
      .execute();
    [parks, schools] = [ids[0]!.id, ids[1]!.id];
  });
  afterAll(async () => {
    if (distanceTable.length)
      process.stdout.write(`\nT-10 distance table\n${distanceTable.join("\n")}\n`);
    await db?.destroy();
  });

  for (const region of regions) {
    test.each([
      [9.99, true],
      [10.0, true],
      [10.01, false],
    ])(
      `AC-05.1/05.2/05.8 ${region.name}: neighbour at %s m → warned: %s`,
      async (metres, warned) => {
        const id = await addAsset(parks, region.lat, region.lon);
        const p = pointAtDistance(region.lat, region.lon, region.bearing, metres);
        const found = await findNearby(db, {
          latitude: p.lat,
          longitude: p.lon,
          categoryId: parks,
        });
        expect(found.map((f) => f.id)).toEqual(warned ? [id] : []);
        if (warned) {
          const oracle = distanceBetween(region, p);
          expect(Math.abs(found[0]!.distanceM - oracle)).toBeLessThan(0.001); // within 1 mm
          distanceTable.push(
            `| ${region.name} | ${region.bearing}° | ${metres.toFixed(2)} | ${oracle.toFixed(6)} | ${found[0]!.distanceM.toFixed(6)} | ${((found[0]!.distanceM - oracle) * 1000).toFixed(4)} |`,
          );
        }
      },
    );
  }

  test("AC-05.1 the warning carries number, name, status and distance, nearest first", async () => {
    const far = await addAsset(parks, ...latLon(pointAtDistance(24.7136, 46.6753, 90, 8)));
    const near = await addAsset(parks, ...latLon(pointAtDistance(24.7136, 46.6753, 90, 2)));
    const found = await findNearby(db, {
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: parks,
    });
    expect(found.map((f) => f.id)).toEqual([near, far]);
    expect(Object.keys(found[0]!).sort()).toEqual(["distanceM", "id", "name", "number", "status"]);
    expect(typeof found[0]!.number).toBe("number");
  });

  test("two assets at the identical point → distance 0, warned", async () => {
    const id = await addAsset(parks, 24.7136, 46.6753);
    const found = await findNearby(db, {
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: parks,
    });
    expect(found).toEqual([expect.objectContaining({ id, distanceM: 0 })]);
  });

  test("AC-05.3 a neighbour of another category → no warning", async () => {
    await addAsset(schools, 24.7136, 46.6753);
    expect(
      await findNearby(db, { latitude: 24.7136, longitude: 46.6753, categoryId: parks }),
    ).toEqual([]);
  });

  test("AC-05.4 a deleted neighbour → no warning", async () => {
    await addAsset(parks, 24.7136, 46.6753, true);
    expect(
      await findNearby(db, { latitude: 24.7136, longitude: 46.6753, categoryId: parks }),
    ).toEqual([]);
  });

  test("AC-05.6 the asset being edited is never its own neighbour; another one still is", async () => {
    const self = await addAsset(parks, 24.7136, 46.6753);
    expect(
      await findNearby(db, {
        latitude: 24.7136,
        longitude: 46.6753,
        categoryId: parks,
        excludeId: self,
      }),
    ).toEqual([]);
    const other = await addAsset(parks, ...latLon(pointAtDistance(24.7136, 46.6753, 0, 5)));
    const found = await findNearby(db, {
      latitude: 24.7136,
      longitude: 46.6753,
      categoryId: parks,
      excludeId: self,
    });
    expect(found.map((f) => f.id)).toEqual([other]);
  });
});

function latLon(p: { lat: number; lon: number }): [number, number] {
  return [p.lat, p.lon];
}
