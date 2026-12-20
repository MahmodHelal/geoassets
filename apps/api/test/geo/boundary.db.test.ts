import { readFileSync } from "node:fs";
import { sql } from "kysely";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { boundaryFiles } from "../../src/db/migrations/002_boundary.ts";
import { isInsideKingdom } from "../../src/modules/geo/boundary.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";

/** T-09 — BRL-11, AC-04.5, ADR-006: land boundary ∪ territorial sea, ST_Covers. */
const reason = await dbUnavailableReason("T-09 boundary");
const METRE_DEG = 1 / 111_320; // one metre of latitude, in degrees (test offsets only)

describe.skipIf(Boolean(reason))("T-09 Kingdom boundary", () => {
  let db: TestDb;
  const land = JSON.stringify(
    (JSON.parse(readFileSync(boundaryFiles.land, "utf8")) as { features: { geometry: unknown }[] })
      .features[0]!.geometry,
  );
  /** Land only, straight from the source file: to show a sea point is covered by the territorial sea. */
  const onLand = async (lat: number, lon: number) =>
    (
      await sql<{
        inside: boolean;
      }>`SELECT ST_Covers(ST_SetSRID(ST_GeomFromGeoJSON(${land}), 4326)::geography,
                ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography) AS inside`.execute(db)
    ).rows[0]!.inside;

  beforeAll(async () => {
    db = createTestDb();
    await resetTestDatabase(db);
  });
  afterAll(async () => db?.destroy());

  test("ADR-006 migration stores one MultiPolygon row that names all three sources", async () => {
    const rows = await db
      .selectFrom("boundary")
      .select(["name", "source", sql<string>`GeometryType(geog::geometry)`.as("type")])
      .execute();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: "kingdom", type: "MULTIPOLYGON" });
    expect(rows[0]!.source).toContain("geoBoundaries");
    expect(rows[0]!.source).toContain("Internal Waters");
    expect(rows[0]!.source).toContain("12 NM");
  });

  test.each([
    ["Riyadh", 24.7136, 46.6753],
    ["Jeddah", 21.5433, 39.1728],
    ["Farasan island", 16.7, 42.12],
  ])("BRL-11 inside: %s", async (_name, lat, lon) => {
    expect(await isInsideKingdom(db, lat, lon)).toBe(true);
  });

  test.each([
    ["Manama (Bahrain)", 26.2285, 50.586],
    ["Amman (Jordan)", 31.9454, 35.9284],
    ["Red Sea mid-sea", 22.0, 38.0],
    ["Riyadh with lat/lon swapped", 46.6753, 24.7136],
  ])("BRL-11 outside: %s", async (_name, lat, lon) => {
    expect(await isInsideKingdom(db, lat, lon)).toBe(false);
  });

  test.each([
    ["internal waters, ≈ 6 km off the Jeddah coast", 21.5433, 39.05],
    ["internal waters, ≈ 17 km off the Jeddah coast", 21.5433, 38.95],
    ["territorial sea, west of Jeddah", 21.5433, 38.8],
  ])("ADR-006 sea point inside: %s", async (_name, lat, lon) => {
    expect(await onLand(lat, lon)).toBe(false);
    expect(await isInsideKingdom(db, lat, lon)).toBe(true);
  });

  test("BRL-11 near the border: a few metres either side of the northernmost land-border vertex", async () => {
    const { rows } = await sql<{ lat: number; lon: number }>`
      SELECT ST_Y(p.geom) AS lat, ST_X(p.geom) AS lon
      FROM boundary b, ST_DumpPoints(b.geog::geometry) p
      ORDER BY ST_Y(p.geom) DESC LIMIT 1`.execute(db);
    const { lat, lon } = rows[0]!;
    expect(await isInsideKingdom(db, lat, lon)).toBe(true); // on the line counts as inside (ST_Covers)
    expect(await isInsideKingdom(db, lat + 5 * METRE_DEG, lon)).toBe(false);
    expect(await isInsideKingdom(db, lat - 5 * METRE_DEG, lon)).toBe(true);
  });

  test("ADR-006 the boundary survives the test database reset (reference data)", async () => {
    await resetTestDatabase(db);
    expect(await isInsideKingdom(db, 24.7136, 46.6753)).toBe(true);
  });
});
