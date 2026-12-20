import { randomBytes } from "node:crypto";
import { hashToken } from "../../src/modules/auth/service.ts";
import type { TestDb } from "./db.ts";

export const ORIGIN = "http://localhost:8080";

/** Inserts a user and returns its id (password hash only valid if given). */
export async function seedUser(
  db: TestDb,
  username: string,
  role: "admin" | "viewer",
  passwordHash = "not-a-real-hash",
  isActive = true,
) {
  const row = await db
    .insertInto("users")
    .values({
      username,
      full_name: `${username} name`,
      role,
      password_hash: passwordHash,
      is_active: isActive,
    })
    .returning("id")
    .executeTakeFirstOrThrow();
  return row.id;
}

/** Opens a session directly in the database and returns the cookie header value. */
export async function sessionCookie(db: TestDb, userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db
    .insertInto("sessions")
    .values({
      token_hash: hashToken(token),
      user_id: userId,
      expires_at: new Date(Date.now() + 3_600_000),
    })
    .execute();
  return `ga_session=${token}`;
}
