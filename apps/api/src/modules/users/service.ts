import { passwordResetSchemaFor } from "@geoassets/shared";
import { sql, type Transaction } from "kysely";
import type { FastifyBaseLogger } from "fastify";
import type { AppContext } from "../../app.ts";
import type { DB } from "../../db/types.ts";
import { Problem } from "../../platform/problem.ts";
import { hashPassword } from "../auth/passwords.ts";

/** PS §5.3 `User`: built from this field list only, never the password hash. */
const userFields = [
  "id",
  "username",
  "full_name as fullName",
  "role",
  "is_active as isActive",
  "version",
] as const;

export type Actor = { id: string; log: FastifyBaseLogger };
type Role = "admin" | "viewer";
export type UserCreate = { username: string; fullName: string; role: Role; password: string };
export type UserUpdate = { fullName?: string; role?: Role; isActive?: boolean; version: number };

const isUniqueViolation = (error: unknown) => (error as { code?: string }).code === "23505";

export function usersService({ db }: AppContext) {
  const findByIdForUpdate = (trx: Transaction<DB>, id: string) =>
    trx
      .selectFrom("users")
      .select(["id", "username", "role", "is_active", "version"])
      .where("id", "=", id)
      .forUpdate()
      .executeTakeFirst();

  return {
    list() {
      return db
        .selectFrom("users")
        .select(userFields)
        .orderBy(sql`lower(username)`)
        .execute();
    },

    async create(actor: Actor, input: UserCreate) {
      const taken = await db
        .selectFrom("users")
        .select("id")
        .where(sql<string>`lower(username)`, "=", input.username.toLowerCase())
        .executeTakeFirst();
      if (taken) throw new Problem(409, "username_taken");
      try {
        const user = await db
          .insertInto("users")
          .values({
            username: input.username,
            full_name: input.fullName.trim(),
            role: input.role,
            password_hash: await hashPassword(input.password),
          })
          .returning(userFields)
          .executeTakeFirstOrThrow();
        actor.log.info(
          { event: "user.created", actorId: actor.id, targetId: user.id, role: user.role },
          "user created",
        );
        return user;
      } catch (error) {
        if (isUniqueViolation(error)) throw new Problem(409, "username_taken"); // concurrent create
        throw error;
      }
    },

    /** FD F-02: self and last-admin guards run inside the transaction (FOR UPDATE), then the version check. */
    async update(actor: Actor, id: string, input: UserUpdate) {
      return db.transaction().execute(async (trx) => {
        const changesAccess = input.role !== undefined || input.isActive !== undefined;
        // Lock the active Administrators first, in a fixed order, so two demotions cannot deadlock
        // or both pass (the second waits and then sees the first one's result).
        const activeAdmins = changesAccess
          ? await trx
              .selectFrom("users")
              .select("id")
              .where("role", "=", "admin")
              .where("is_active", "=", true)
              .orderBy("id")
              .forUpdate()
              .execute()
          : [];
        const target = await findByIdForUpdate(trx, id);
        if (!target) throw new Problem(404, "not_found");

        const roleChanges = input.role !== undefined && input.role !== target.role;
        const activeChanges = input.isActive !== undefined && input.isActive !== target.is_active;
        if (target.id === actor.id && (roleChanges || activeChanges))
          throw new Problem(422, "self_change_forbidden");
        if (target.version !== input.version) throw new Problem(409, "version_conflict");

        const removesAdmin =
          target.role === "admin" &&
          target.is_active &&
          (input.role === "viewer" || input.isActive === false);
        if (removesAdmin && activeAdmins.filter((a) => a.id !== target.id).length === 0) {
          throw new Problem(422, "last_admin");
        }
        if (changesAccess && !activeAdmins.some((a) => a.id === actor.id)) {
          throw new Problem(403, "forbidden"); // the actor lost admin rights meanwhile
        }

        const user = await trx
          .updateTable("users")
          .set({
            ...(input.fullName !== undefined ? { full_name: input.fullName.trim() } : {}),
            ...(input.role !== undefined ? { role: input.role } : {}),
            ...(input.isActive !== undefined ? { is_active: input.isActive } : {}),
            version: sql`version + 1`,
            updated_at: sql`now()`,
          })
          .where("id", "=", id)
          .returning(userFields)
          .executeTakeFirstOrThrow();
        if (input.isActive === false)
          await trx.deleteFrom("sessions").where("user_id", "=", id).execute();

        const fields = (["fullName", "role", "isActive"] as const).filter(
          (k) => input[k] !== undefined,
        );
        actor.log.info(
          { event: "user.updated", actorId: actor.id, targetId: id, fields },
          "user updated",
        );
        // PS §10 / review #6: access changes have their own security events.
        const ids = { actorId: actor.id, targetId: id };
        if (roleChanges)
          actor.log.info({ event: "user.role_changed", ...ids, role: input.role }, "role changed");
        if (activeChanges) {
          const event = input.isActive ? "user.activated" : "user.deactivated";
          actor.log.info({ event, ...ids }, event);
        }
        return user;
      });
    },

    /** AC-02.3: another user only; the new hash replaces the old one and that user's sessions end. */
    async resetPassword(actor: Actor, id: string, password: string) {
      const passwordHash = await hashPassword(password);
      await db.transaction().execute(async (trx) => {
        const target = await findByIdForUpdate(trx, id);
        if (!target) throw new Problem(404, "not_found");
        // Review #4: compare the stored (canonical) id, not the id as typed in the URL.
        if (target.id === actor.id) throw new Problem(422, "self_change_forbidden");
        if (!passwordResetSchemaFor(target.username).safeParse({ password }).success) {
          throw new Problem(422, "validation", { errors: [{ field: "password", code: "custom" }] });
        }
        await trx
          .updateTable("users")
          .set({ password_hash: passwordHash, version: sql`version + 1`, updated_at: sql`now()` })
          .where("id", "=", id)
          .execute();
        await trx.deleteFrom("sessions").where("user_id", "=", id).execute();
      });
      actor.log.info(
        { event: "user.password_reset", actorId: actor.id, targetId: id },
        "password reset",
      );
    },
  };
}

export type UsersService = ReturnType<typeof usersService>;
