import { assetCreateDataSchema, normalizeArabic } from "@geoassets/shared";
import { sql, type Kysely } from "kysely";
import type { FastifyBaseLogger } from "fastify";
import type { z } from "zod";
import type { AppContext } from "../../app.ts";
import type { DB } from "../../db/types.ts";
import { Problem, type FieldError } from "../../platform/problem.ts";
import { processPhoto } from "../files/photos.ts";
import { isInsideKingdom } from "../geo/boundary.ts";
import { findNearby, toJsonNumber } from "../geo/nearby.ts";

type Actor = { id: string; log: FastifyBaseLogger };
type AssetCreate = z.infer<typeof assetCreateDataSchema>;

/** PS §5.3 `AssetDetail`, built from this field list only. */
export function selectAssetDetail(db: Kysely<DB>) {
  return db
    .selectFrom("assets")
    .select([
      "id",
      "number",
      "name",
      "category_id as categoryId",
      "status",
      sql<number>`ST_Y(location::geometry)`.as("latitude"),
      sql<number>`ST_X(location::geometry)`.as("longitude"),
      "notes",
      sql<boolean>`photo_key IS NOT NULL`.as("hasPhoto"),
      "registered_at as registeredAt",
      "version",
      "deleted_at as deletedAt",
    ]);
}

type DetailRow = Awaited<
  ReturnType<ReturnType<typeof selectAssetDetail>["executeTakeFirstOrThrow"]>
>;
export const toAssetDetail = (r: DetailRow) => ({
  id: r.id,
  number: toJsonNumber(r.number),
  name: r.name,
  categoryId: r.categoryId,
  status: r.status,
  latitude: Number(r.latitude),
  longitude: Number(r.longitude),
  notes: r.notes,
  hasPhoto: r.hasPhoto,
  registeredAt: r.registeredAt.toISOString(),
  version: r.version,
});

/** Zod issues → the PS §5.1 errors[] shape. */
export function validationProblem(issues: z.core.$ZodIssue[]) {
  const errors: FieldError[] = issues.map((i) => ({
    field: i.path.join("."),
    code: i.message && i.code === "custom" ? i.message : i.code,
  }));
  const business = errors.find(
    (e) => e.code === "location_incomplete" || e.code === "invalid_date_range",
  );
  return new Problem(422, (business?.code as "location_incomplete") ?? "validation", { errors });
}

export function assetsService({ db, photos }: AppContext) {
  async function byKey(key: string) {
    const row = await selectAssetDetail(db).where("create_request_id", "=", key).executeTakeFirst();
    if (!row) return undefined;
    if (row.deletedAt) throw new Problem(410, "asset_deleted"); // FD F-04: no data for a deleted asset
    return toAssetDetail(row);
  }

  return {
    /** FD F-04 sequence: key → schema → boundary → nearby → photo → one INSERT (autocommit). */
    async create(actor: Actor, key: string, rawData: unknown, photo?: Buffer) {
      const replay = await byKey(key);
      if (replay) return { status: 200 as const, asset: replay };

      const parsed = assetCreateDataSchema.safeParse(rawData);
      if (!parsed.success) throw validationProblem(parsed.error.issues);
      const data: AssetCreate = parsed.data;

      const category = await db
        .selectFrom("categories")
        .select("id")
        .where("id", "=", data.categoryId)
        .executeTakeFirst();
      if (!category)
        throw new Problem(422, "validation", {
          errors: [{ field: "categoryId", code: "not_found" }],
        });
      if (!(await isInsideKingdom(db, data.latitude, data.longitude)))
        throw new Problem(422, "outside_boundary");

      const nearby = await findNearby(db, {
        latitude: data.latitude,
        longitude: data.longitude,
        categoryId: data.categoryId,
      });
      const acknowledged = new Set(data.acknowledgedNearbyIds ?? []);
      if (nearby.some((n) => !acknowledged.has(n.id))) {
        // A retry of the same form racing the first send may find that send's asset as a
        // neighbour: it is the same asset, not a warning (BRL-20).
        const sameSend = await byKey(key);
        if (sameSend) return { status: 200 as const, asset: sameSend };
        throw new Problem(409, "nearby_assets", { nearby });
      }

      const processed = photo ? await processPhoto(photo) : undefined;
      const photoKey = processed ? await photos.write(processed) : undefined;
      let committed = false;
      try {
        const inserted = await db
          .insertInto("assets")
          .values({
            name: data.name,
            name_search: normalizeArabic(data.name),
            category_id: data.categoryId,
            status: data.status,
            location: sql`ST_SetSRID(ST_MakePoint(${data.longitude}, ${data.latitude}), 4326)::geography`,
            notes: data.notes ? data.notes : null,
            photo_key: photoKey ?? null,
            photo_type: processed?.type ?? null,
            create_request_id: key,
          })
          .onConflict((oc) => oc.column("create_request_id").doNothing())
          .returning("id")
          .executeTakeFirst();
        if (!inserted) {
          // Key race (FD F-04): the other request won; return its asset, keep no file of ours.
          const winner = await byKey(key);
          if (!winner) throw new Error("idempotency key taken but no asset found");
          return { status: 200 as const, asset: winner };
        }
        committed = true;
        actor.log.info(
          { event: "asset.created", actorId: actor.id, targetId: inserted.id },
          "asset created",
        );
        return {
          status: 201 as const,
          asset: toAssetDetail(
            await selectAssetDetail(db).where("id", "=", inserted.id).executeTakeFirstOrThrow(),
          ),
        };
      } finally {
        if (photoKey && !committed) await photos.remove(photoKey);
      }
    },
  };
}
