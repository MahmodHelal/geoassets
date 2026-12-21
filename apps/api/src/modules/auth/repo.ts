import { sql, type Kysely } from "kysely";
import type { DB } from "../../db/types.ts";

export type SessionUser = {
  id: string;
  username: string;
  fullName: string;
  role: "admin" | "viewer";
  isActive: boolean;
};

const userColumns = [
  "users.id",
  "users.username",
  "users.full_name as fullName",
  "users.role",
  "users.is_active as isActive",
] as const;

export function authRepo(db: Kysely<DB>) {
  return {
    findUserForLogin(usernameCi: string) {
      return db
        .selectFrom("users")
        .select([...userColumns, "users.password_hash as passwordHash"])
        .where(sql<string>`lower(username)`, "=", usernameCi)
        .executeTakeFirst();
    },

    async countFailures(by: { usernameCi: string } | { ip: string }, since: Date) {
      const q = db
        .selectFrom("login_failures")
        .select(sql<string>`count(*)`.as("n"))
        .where("failed_at", ">", since);
      const row = await (
        "usernameCi" in by
          ? q.where("username_ci", "=", by.usernameCi)
          : q.where(sql<boolean>`ip = ${by.ip}::inet`)
      ).executeTakeFirstOrThrow();
      return Number(row.n);
    },

    /**
     * Review #3: blocked for 15 minutes after the failure that reached the limit, not only while
     * the limit is reached in a rolling window: some failure f in the last 15 minutes had at least
     * `limit` failures in the 15 minutes ending at f.
     */
    async isBlocked(
      by: { usernameCi: string } | { ip: string },
      at: Date,
      since: Date,
      limit: number,
    ) {
      const match = (alias: "f" | "g") =>
        "usernameCi" in by
          ? sql`${sql.ref(`${alias}.username_ci`)} = ${by.usernameCi}`
          : sql`${sql.ref(`${alias}.ip`)} = ${by.ip}::inet`;
      const { rows } = await sql<{ blocked: boolean }>`
        SELECT EXISTS (
          SELECT 1 FROM login_failures f
          WHERE ${match("f")} AND f.failed_at > ${since} AND f.failed_at <= ${at}
            AND (SELECT count(*) FROM login_failures g
                 WHERE ${match("g")} AND g.failed_at > f.failed_at - interval '15 minutes'
                   AND g.failed_at <= f.failed_at) >= ${limit}
        ) AS blocked`.execute(db);
      return rows[0]!.blocked;
    },

    /** Recorded before the password is checked (review #2), removed again on success. */
    async recordFailure(usernameCi: string, ip: string | null, at: Date) {
      const row = await db
        .insertInto("login_failures")
        .values({ username_ci: usernameCi.slice(0, 30), ip, failed_at: at })
        .returning("id")
        .executeTakeFirstOrThrow();
      return row.id;
    },

    async deleteFailure(id: string | number) {
      await db.deleteFrom("login_failures").where("id", "=", String(id)).execute();
    },

    /**
     * Review #1: the session is created only if, under a lock on the user row, the password hash
     * that was verified is still current and the account still active. A concurrent reset or
     * deactivation either runs first (this returns false) or after (it deletes this session).
     */
    async createSessionIfUnchanged(
      userId: string,
      verifiedHash: string,
      session: { tokenHash: Buffer; now: Date; expiresAt: Date },
      failureId: string | number,
    ) {
      return db.transaction().execute(async (trx) => {
        const user = await trx
          .selectFrom("users")
          .select(["password_hash", "is_active"])
          .where("id", "=", userId)
          .forUpdate()
          .executeTakeFirst();
        if (!user || user.password_hash !== verifiedHash || !user.is_active) return false;
        await trx.deleteFrom("login_failures").where("id", "=", String(failureId)).execute();
        await trx
          .insertInto("sessions")
          .values({
            token_hash: session.tokenHash,
            user_id: userId,
            created_at: session.now,
            last_seen_at: session.now,
            expires_at: session.expiresAt,
          })
          .execute();
        return true;
      });
    },

    async createSession(tokenHash: Buffer, userId: string, now: Date, expiresAt: Date) {
      await db
        .insertInto("sessions")
        .values({
          token_hash: tokenHash,
          user_id: userId,
          created_at: now,
          last_seen_at: now,
          expires_at: expiresAt,
        })
        .execute();
    },

    findSession(tokenHash: Buffer) {
      return db
        .selectFrom("sessions")
        .innerJoin("users", "users.id", "sessions.user_id")
        .select([
          ...userColumns,
          "sessions.last_seen_at as lastSeenAt",
          "sessions.expires_at as expiresAt",
        ])
        .where("sessions.token_hash", "=", tokenHash)
        .executeTakeFirst();
    },

    async touchSession(tokenHash: Buffer, now: Date) {
      await db
        .updateTable("sessions")
        .set({ last_seen_at: now })
        .where("token_hash", "=", tokenHash)
        .execute();
    },

    async deleteSession(tokenHash: Buffer) {
      await db.deleteFrom("sessions").where("token_hash", "=", tokenHash).execute();
    },

    async deleteUserSessions(userId: string) {
      await db.deleteFrom("sessions").where("user_id", "=", userId).execute();
    },
  };
}
