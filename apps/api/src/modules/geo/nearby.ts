import { sql, type Kysely } from "kysely";
import type { DB } from "../../db/types.ts";

/** BRL-12: other active assets of the same category within this distance (metres, inclusive). */
export const NEARBY_RADIUS_M = 10;
const INDEX_MARGIN_M = 0.001;

export type NearbyAsset = {
  id: string;
  number: number;
  name: string;
  status: "good" | "needs_maintenance" | "out_of_service";
  distanceM: number;
};

/** PS §5.3: bigint asset numbers are sent as JSON integers, checked to stay below 2^53. */
export function toJsonNumber(value: string | number | bigint): number {
  const n = Number(value);
  if (!Number.isSafeInteger(n))
    throw new Error(`asset number ${String(value)} is not a safe integer`);
  return n;
}

/**
 * FD F-05 / ADR-005: geodesic distance on the WGS84 spheroid (PostGIS geography),
 * in metres, unrounded; nearest first. `excludeId` is the asset being edited (AC-05.6).
 */
export async function findNearby(
  db: Kysely<DB>,
  q: { latitude: number; longitude: number; categoryId: string; excludeId?: string },
): Promise<NearbyAsset[]> {
  const point = sql`ST_SetSRID(ST_MakePoint(${q.longitude}, ${q.latitude}), 4326)::geography`;
  let query = db
    .selectFrom("assets")
    .select([
      "id",
      "number",
      "name",
      "status",
      sql<number>`ST_Distance(location, ${point})`.as("distanceM"),
    ])
    .where("deleted_at", "is", null)
    .where("category_id", "=", q.categoryId)
    // ST_DWithin only narrows the search through the GiST index (1 mm wider than the rule).
    // The rule itself is decided on the same ST_Distance value that is reported: at exactly
    // 10 m ST_DWithin's internal spheroid check can disagree with ST_Distance by < 1 nm.
    .where(sql<boolean>`ST_DWithin(location, ${point}, ${NEARBY_RADIUS_M + INDEX_MARGIN_M})`)
    .where(sql<boolean>`ST_Distance(location, ${point}) <= ${NEARBY_RADIUS_M}`)
    .orderBy("distanceM");
  if (q.excludeId) query = query.where("id", "<>", q.excludeId);
  const rows = await query.execute();
  return rows.map((r) => ({
    ...r,
    number: toJsonNumber(r.number),
    distanceM: Number(r.distanceM),
  }));
}
