import { sql, type Kysely } from "kysely";
import type { FastifyBaseLogger } from "fastify";
import type { AppContext } from "../../app.ts";
import type { DB } from "../../db/types.ts";
import { Problem } from "../../platform/problem.ts";

export type CategoryInput = { nameAr: string; nameEn: string };
type Actor = { id: string; log: FastifyBaseLogger };

/** PS §5.3 `Category`: active-asset count for filters/dashboard, inUse includes deleted assets (BRL-16). */
function selectCategories(db: Kysely<DB>) {
  return db
    .selectFrom("categories as c")
    .leftJoin("assets as a", "a.category_id", "c.id")
    .select([
      "c.id",
      "c.name_ar as nameAr",
      "c.name_en as nameEn",
      "c.version",
      sql<number>`(count(a.id) FILTER (WHERE a.deleted_at IS NULL))::int`.as("activeAssetCount"),
      sql<boolean>`count(a.id) > 0`.as("inUse"),
    ])
    .groupBy("c.id")
    .orderBy("c.created_at");
}

/** BRL-15: unique per language, as typed after trimming (ADR-010); each taken name is reported. */
async function assertNamesFree(db: Kysely<DB>, input: CategoryInput, exceptId?: string) {
  let q = db
    .selectFrom("categories")
    .select(["name_ar", "name_en"])
    .where((eb) => eb.or([eb("name_ar", "=", input.nameAr), eb("name_en", "=", input.nameEn)]));
  if (exceptId) q = q.where("id", "<>", exceptId);
  const clashes = await q.execute();
  const errors = [
    ...(clashes.some((c) => c.name_ar === input.nameAr)
      ? [{ field: "nameAr", code: "name_ar_taken" }]
      : []),
    ...(clashes.some((c) => c.name_en === input.nameEn)
      ? [{ field: "nameEn", code: "name_en_taken" }]
      : []),
  ];
  if (errors.length)
    throw new Problem(409, errors[0]!.code as "name_ar_taken" | "name_en_taken", { errors });
}

/** A concurrent insert can still hit the unique constraint: report it the same way. */
function uniqueViolation(error: unknown): never {
  const e = error as { code?: string; constraint?: string };
  if (e.code === "23505") {
    const ar = e.constraint?.includes("name_ar");
    const code = ar ? "name_ar_taken" : "name_en_taken";
    throw new Problem(409, code, { errors: [{ field: ar ? "nameAr" : "nameEn", code }] });
  }
  throw error;
}

export function categoriesService({ db }: AppContext) {
  // Read inside the change's own transaction: afterwards another user may have changed it (B-64).
  const byId = (trx: Kysely<DB>, id: string) =>
    selectCategories(trx).where("c.id", "=", id).executeTakeFirstOrThrow();

  return {
    list: () => selectCategories(db).execute(),

    async create(actor: Actor, input: CategoryInput) {
      await assertNamesFree(db, input);
      const created = await db
        .transaction()
        .execute(async (trx) => {
          const { id } = await trx
            .insertInto("categories")
            .values({ name_ar: input.nameAr, name_en: input.nameEn })
            .returning("id")
            .executeTakeFirstOrThrow();
          return byId(trx, id);
        })
        .catch(uniqueViolation);
      actor.log.info(
        { event: "category.created", actorId: actor.id, targetId: created.id },
        "category created",
      );
      return created;
    },

    async update(actor: Actor, id: string, input: CategoryInput & { version: number }) {
      const updated = await db
        .transaction()
        .execute(async (trx) => {
          const current = await trx
            .selectFrom("categories")
            .select("version")
            .where("id", "=", id)
            .forUpdate()
            .executeTakeFirst();
          if (!current) throw new Problem(404, "not_found");
          if (current.version !== input.version) throw new Problem(409, "version_conflict");
          await assertNamesFree(trx, input, id);
          await trx
            .updateTable("categories")
            .set({
              name_ar: input.nameAr,
              name_en: input.nameEn,
              version: sql`version + 1`,
              updated_at: sql`now()`,
            })
            .where("id", "=", id)
            .execute();
          return byId(trx, id);
        })
        .catch(uniqueViolation);
      actor.log.info(
        { event: "category.updated", actorId: actor.id, targetId: id },
        "category updated",
      );
      return updated;
    },

    /** AC-03.4/03.5: refused while any asset, deleted ones included, uses it; the FK is the backstop. */
    async remove(actor: Actor, id: string) {
      await db
        .transaction()
        .execute(async (trx) => {
          const current = await trx
            .selectFrom("categories")
            .select("id")
            .where("id", "=", id)
            .forUpdate()
            .executeTakeFirst();
          if (!current) throw new Problem(404, "not_found");
          const used = await trx
            .selectFrom("assets")
            .select(sql`1`.as("one"))
            .where("category_id", "=", id)
            .limit(1)
            .executeTakeFirst();
          if (used) throw new Problem(409, "category_in_use");
          await trx.deleteFrom("categories").where("id", "=", id).execute();
        })
        .catch((error: unknown) => {
          if ((error as { code?: string }).code === "23503")
            throw new Problem(409, "category_in_use");
          throw error;
        });
      actor.log.info(
        { event: "category.deleted", actorId: actor.id, targetId: id },
        "category deleted",
      );
    },
  };
}
