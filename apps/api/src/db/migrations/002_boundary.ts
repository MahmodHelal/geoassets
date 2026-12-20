import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sql, type Kysely } from "kysely";

/**
 * T-09 — ADR-006: load the land boundary and the territorial sea unchanged (no simplification,
 * no buffer) and store their union as one geography row. Sources and licences: data/boundary/SOURCE.md.
 */
const dir = (name: string) =>
  fileURLToPath(new URL(`../../../../../data/boundary/${name}`, import.meta.url));
export const boundaryFiles = {
  land: dir("geoBoundaries-SAU-ADM0.geojson"),
  internalWaters: dir("marineregions-SAU-internal-waters.geojson"),
  sea: dir("marineregions-SAU-12nm.geojson"),
};

const SOURCE =
  "geoBoundaries gbOpen SAU ADM0 (© OpenStreetMap contributors, ODbL 1.0) ∪ Marine Regions Saudi Arabian Internal Waters, " +
  "MRGID 49501 ∪ Marine Regions Saudi Arabian 12 NM, MRGID 49079 (Flanders Marine Institute, CC BY 4.0)";

/** Every geometry of a GeoJSON FeatureCollection, as GeoJSON geometry strings (lon/lat, WGS84). */
function geometries(file: string): string[] {
  const doc = JSON.parse(readFileSync(file, "utf8")) as { features: { geometry: unknown }[] };
  if (!doc.features?.length) throw new Error(`${file}: no features`);
  return doc.features.map((f) => JSON.stringify(f.geometry));
}

export async function up(db: Kysely<unknown>) {
  // Internal waters lie between the coast and the baselines, where the 12 NM band starts (ADR-006 amendment).
  const parts = [
    ...geometries(boundaryFiles.land),
    ...geometries(boundaryFiles.internalWaters),
    ...geometries(boundaryFiles.sea),
  ];
  const values = sql.join(parts.map((g) => sql`(ST_SetSRID(ST_GeomFromGeoJSON(${g}), 4326))`));
  await sql`
    INSERT INTO boundary (name, geog, source)
    SELECT 'kingdom', ST_Multi(ST_CollectionExtract(ST_Union(g), 3))::geography, ${SOURCE}
    FROM (VALUES ${values}) AS parts(g)`.execute(db);
}
