import {
  assetCreateDataSchema,
  assetQuerySchema,
  assetUpdateDataSchema,
  normalizeArabic,
} from "@geoassets/shared";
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
export type AssetQuery = z.infer<typeof assetQuerySchema>;

/** BRL-14: every read starts here, so a deleted asset can never be returned. */
export const activeAssets = (db: Kysely<DB>) =>
  db.selectFrom("assets").where("deleted_at", "is", null);

/** ADR-010: a LIKE pattern that matches the text literally (%, _ and \ escaped). */
const containsPattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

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
    /** F-08–F-10 / BRL-17: one result feeds both the map and the list. */
    async list(q: AssetQuery) {
      let query = activeAssets(db).select([
        "id",
        "number",
        "name",
        "category_id as categoryId",
        "status",
        sql<number>`ST_Y(location::geometry)`.as("latitude"),
        sql<number>`ST_X(location::geometry)`.as("longitude"),
        "registered_at as registeredAt",
      ]);
      const text = q.q?.trim();
      if (text) {
        const name = containsPattern(normalizeArabic(text));
        const number = containsPattern(text);
        query = query.where(
          sql<boolean>`(name_search LIKE ${name} ESCAPE '\\' OR number::text LIKE ${number} ESCAPE '\\')`,
        );
      }
      if (q.categoryId) query = query.where("category_id", "=", q.categoryId);
      if (q.status) query = query.where("status", "=", q.status);
      // AC-10.7: whole days in Riyadh time, both ends included.
      if (q.from)
        query = query.where(
          sql<boolean>`registered_at >= (${q.from}::date)::timestamp AT TIME ZONE 'Asia/Riyadh'`,
        );
      if (q.to)
        query = query.where(
          sql<boolean>`registered_at < (${q.to}::date + 1)::timestamp AT TIME ZONE 'Asia/Riyadh'`,
        );
      const rows = await query.orderBy("number", "desc").execute();
      const items = rows.map((r) => ({
        ...r,
        number: toJsonNumber(r.number),
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        registeredAt: r.registeredAt.toISOString(),
      }));
      return { total: items.length, items };
    },

    /** F-11: 404 also for a deleted asset. */
    async get(id: string) {
      const row = await selectAssetDetail(db)
        .where("id", "=", id)
        .where("deleted_at", "is", null)
        .executeTakeFirst();
      if (!row) throw new Problem(404, "not_found");
      return toAssetDetail(row);
    },

    async photo(id: string) {
      const row = await activeAssets(db)
        .select(["photo_key", "photo_type"])
        .where("id", "=", id)
        .executeTakeFirst();
      if (!row?.photo_key || !row.photo_type) throw new Problem(404, "not_found");
      return { data: await photos.read(row.photo_key), type: row.photo_type };
    },

    /** FD F-04 sequence: key → schema → boundary → nearby → photo → one INSERT (autocommit). */
    /**
     * FD F-06 / PS §5.3: omitted = unchanged; boundary only when the location changes; nearby only
     * when location or category changes (self excluded); version checked under a row lock; a new
     * photo is written before the commit and the replaced or removed one deleted after it.
     */
    async update(actor: Actor, id: string, rawData: unknown, photo?: Buffer) {
      const parsed = assetUpdateDataSchema.safeParse(rawData);
      if (!parsed.success) throw validationProblem(parsed.error.issues);
      const data = parsed.data;
      if (photo && data.removePhoto) throw new Problem(422, "photo_conflict");

      const current = await selectAssetDetail(db)
        .where("id", "=", id)
        .where("deleted_at", "is", null)
        .executeTakeFirst();
      if (!current) throw new Problem(404, "not_found");
      const conflict = () =>
        new Problem(409, "version_conflict", { current: toAssetDetail(current) });
      if (current.version !== data.version) throw conflict();

      if (data.categoryId !== undefined && data.categoryId !== current.categoryId) {
        const category = await db
          .selectFrom("categories")
          .select("id")
          .where("id", "=", data.categoryId)
          .executeTakeFirst();
        if (!category)
          throw new Problem(422, "validation", {
            errors: [{ field: "categoryId", code: "not_found" }],
          });
      }
      const latitude = data.latitude ?? Number(current.latitude);
      const longitude = data.longitude ?? Number(current.longitude);
      const categoryId = data.categoryId ?? current.categoryId;
      const moved =
        latitude !== Number(current.latitude) || longitude !== Number(current.longitude);
      if (moved && !(await isInsideKingdom(db, latitude, longitude)))
        throw new Problem(422, "outside_boundary");
      if (moved || categoryId !== current.categoryId) {
        const nearby = await findNearby(db, { latitude, longitude, categoryId, excludeId: id });
        const acknowledged = new Set(data.acknowledgedNearbyIds ?? []);
        if (nearby.some((n) => !acknowledged.has(n.id)))
          throw new Problem(409, "nearby_assets", { nearby });
      }

      const processed = photo ? await processPhoto(photo) : undefined;
      const newKey = processed ? await photos.write(processed) : undefined;
      let committed = false;
      try {
        const updated = await db.transaction().execute(async (trx) => {
          const locked = await trx
            .selectFrom("assets")
            .select(["version", "photo_key"])
            .where("id", "=", id)
            .where("deleted_at", "is", null)
            .forUpdate()
            .executeTakeFirst();
          if (!locked) throw new Problem(404, "not_found");
          if (locked.version !== data.version) {
            const fresh = await selectAssetDetail(trx)
              .where("id", "=", id)
              .executeTakeFirstOrThrow();
            throw new Problem(409, "version_conflict", { current: toAssetDetail(fresh) });
          }
          await trx
            .updateTable("assets")
            .set({
              ...(data.name !== undefined
                ? { name: data.name, name_search: normalizeArabic(data.name) }
                : {}),
              ...(data.categoryId !== undefined ? { category_id: data.categoryId } : {}),
              ...(data.status !== undefined ? { status: data.status } : {}),
              ...(moved
                ? {
                    location: sql`ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography`,
                  }
                : {}),
              ...(data.notes !== undefined ? { notes: data.notes ? data.notes : null } : {}),
              ...(processed ? { photo_key: newKey!, photo_type: processed.type } : {}),
              ...(data.removePhoto ? { photo_key: null, photo_type: null } : {}),
              version: sql`version + 1`,
              updated_at: sql`now()`,
            })
            .where("id", "=", id)
            .execute();
          return { oldKey: locked.photo_key };
        });
        committed = true;
        if (updated.oldKey && (processed || data.removePhoto)) await photos.remove(updated.oldKey); // after commit
        actor.log.info(
          { event: "asset.updated", actorId: actor.id, targetId: id },
          "asset updated",
        );
        return toAssetDetail(
          await selectAssetDetail(db).where("id", "=", id).executeTakeFirstOrThrow(),
        );
      } finally {
        if (newKey && !committed) await photos.remove(newKey);
      }
    },

    /** FD F-07: soft delete; the photo file is kept (DEC-65); a second delete → 404. */
    async remove(actor: Actor, id: string) {
      const result = await db
        .updateTable("assets")
        .set({ deleted_at: sql`now()`, updated_at: sql`now()` })
        .where("id", "=", id)
        .where("deleted_at", "is", null)
        .executeTakeFirst();
      if (Number(result.numUpdatedRows) === 0) throw new Problem(404, "not_found");
      actor.log.info({ event: "asset.deleted", actorId: actor.id, targetId: id }, "asset deleted");
    },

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
