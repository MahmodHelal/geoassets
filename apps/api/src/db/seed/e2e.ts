import type { Kysely } from "kysely";
import { hashPassword } from "../../modules/auth/passwords.ts";
import type { DB } from "../types.ts";
import { resetTestDatabase } from "./reset.ts";

/**
 * E2E fixture (T-16 onward): a reset *_test database with synthetic accounts. The password is a
 * test value for a local test database only; it is never used anywhere else.
 */
export const E2E_PASSWORD = "E2e-Local-Test-Pass-1";
export const e2eUsers = [
  { username: "e2e.admin", full_name: "مدير الاختبار", role: "admin", is_active: true },
  { username: "e2e.viewer", full_name: "Viewer Test", role: "viewer", is_active: true },
  { username: "e2e.inactive", full_name: "Inactive Test", role: "viewer", is_active: false },
] as const;

export async function seedE2E(db: Kysely<DB>) {
  await resetTestDatabase(db);
  const password_hash = await hashPassword(E2E_PASSWORD);
  await db
    .insertInto("users")
    .values(e2eUsers.map((u) => ({ ...u, password_hash })))
    .execute();
}
