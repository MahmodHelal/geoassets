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

    async recordFailure(usernameCi: string, ip: string | null, at: Date) {
      await db
        .insertInto("login_failures")
        .values({ username_ci: usernameCi.slice(0, 30), ip, failed_at: at })
        .execute();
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
