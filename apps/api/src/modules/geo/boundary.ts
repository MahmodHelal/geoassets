import { sql, type Kysely } from "kysely";
import type { DB } from "../../db/types.ts";

/**
 * BRL-11 / ADR-006: is the point inside the Kingdom (land + territorial sea)?
 * ST_Covers: a point exactly on the line counts as inside. Arguments are latitude, longitude;
 * PostGIS points are built as (longitude, latitude).
 */
export async function isInsideKingdom(
  db: Kysely<DB>,
  latitude: number,
  longitude: number,
): Promise<boolean> {
  const { rows } = await sql<{ inside: boolean }>`
    SELECT EXISTS (
      SELECT 1 FROM boundary
      WHERE name = 'kingdom'
        AND ST_Covers(geog, ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography)
    ) AS inside`.execute(db);
  return rows[0]!.inside;
}
