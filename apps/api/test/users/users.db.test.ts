import { afterAll, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { hashPassword } from "../../src/modules/auth/passwords.ts";
import { captureStream, testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";
import { ORIGIN, seedUser, sessionCookie } from "../support/sessions.ts";

/** T-07 — F-02 Users API: AC-02.1–02.9, BRL-02–05, BRL-23 (PS §5.2, FD F-02). */
const reason = await dbUnavailableReason("T-07 users API");
const PASSWORD = "Correct-Horse-12";

describe.skipIf(Boolean(reason))("T-07 users API", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let logs: ReturnType<typeof captureStream>;
  let adminId: string;
  let admin: string; // cookie
  let viewerId: string;

  beforeEach(async () => {
    await app?.close();
    db ??= createTestDb();
    await resetTestDatabase(db);
    adminId = await seedUser(db, "Ali.Saleh", "admin", await hashPassword(PASSWORD));
    viewerId = await seedUser(db, "viewer.one", "viewer", await hashPassword(PASSWORD));
    admin = await sessionCookie(db, adminId);
    logs = captureStream();
    app = await buildApp(testConfig({ LOG_LEVEL: "info" }), { db, logStream: logs.stream });
  });
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  const call = (
    method: "GET" | "POST" | "PATCH" | "DELETE",
    url: string,
    cookie: string,
    payload?: object,
  ) =>
    app.inject({
      method,
      url,
      headers: { origin: ORIGIN, cookie },
      ...(payload ? { payload } : {}),
    });
  const login = (username: string, password: string) =>
    app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers: { origin: ORIGIN },
      payload: { username, password },
    });
  const versionOf = async (id: string) =>
    (await db.selectFrom("users").select("version").where("id", "=", id).executeTakeFirstOrThrow())
      .version;

  test("F-02 list returns the user fields and never the password hash", async () => {
    const res = await call("GET", "/api/users", admin);
    expect(res.statusCode).toBe(200);
    const list = res.json() as Record<string, unknown>[];
    expect(list).toHaveLength(2);
    expect(Object.keys(list[0]!).sort()).toEqual([
      "fullName",
      "id",
      "isActive",
      "role",
      "username",
      "version",
    ]);
    expect(res.body).not.toContain("argon2");
  });

  test("AC-02.1 an Admin creates a Viewer who can sign in with that role", async () => {
    const res = await call("POST", "/api/users", admin, {
      username: "Sara.Ali",
      fullName: "سارة علي",
      role: "viewer",
      password: "Another-Pass-34",
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().user).toMatchObject({
      username: "Sara.Ali",
      fullName: "سارة علي",
      role: "viewer",
      isActive: true,
      version: 1,
    });
    expect(res.body).not.toContain("Another-Pass-34");
    const signIn = await login("sara.ali", "Another-Pass-34");
    expect(signIn.statusCode).toBe(200);
    expect(signIn.json().user.role).toBe("viewer");
  });

  test.each([
    ["ab", 422],
    ["abc", 201],
    ["a".repeat(30), 201],
    ["a".repeat(31), 422],
    ["has space", 422],
    ["عربي.user", 422],
  ])("AC-02.9 username %j → %i", async (username, status) => {
    const res = await call("POST", "/api/users", admin, {
      username,
      fullName: "Name",
      role: "viewer",
      password: PASSWORD + "x",
    });
    expect(res.statusCode).toBe(status);
    if (status === 422) expect(res.json().code).toBe("validation");
  });

  test("AC-02.9 a username differing only in letter case → 409 username_taken", async () => {
    const res = await call("POST", "/api/users", admin, {
      username: "ALI.SALEH",
      fullName: "Name",
      role: "viewer",
      password: PASSWORD + "x",
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().code).toBe("username_taken");
  });

  test("AC-02.9 full name over 100 characters, and weak or username-equal passwords, are refused", async () => {
    const base = {
      username: "new.user",
      fullName: "Name",
      role: "viewer",
      password: PASSWORD + "x",
    };
    for (const body of [
      { ...base, fullName: "ن".repeat(101) },
      { ...base, password: "short-pass" },
      { ...base, username: "new.user.name", password: "new.user.name" },
    ]) {
      const res = await call("POST", "/api/users", admin, body);
      expect(res.statusCode).toBe(422);
    }
    const ok = await call("POST", "/api/users", admin, { ...base, fullName: "ن".repeat(100) });
    expect(ok.statusCode).toBe(201);
  });

  test("AC-02.2 an Admin edits another user's name and role; version goes up; logged", async () => {
    const res = await call("PATCH", `/api/users/${viewerId}`, admin, {
      fullName: "Viewer Renamed",
      role: "admin",
      version: 1,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user).toMatchObject({
      fullName: "Viewer Renamed",
      role: "admin",
      version: 2,
    });
    const line = logs
      .text()
      .split("\n")
      .find((l) => l.includes('"event":"user.updated"'));
    expect(line).toContain(`"actorId":"${adminId}"`);
    expect(line).toContain(`"targetId":"${viewerId}"`);
  });

  test("AC-02.2 / BRL-23 deactivation ends the user's sessions at once", async () => {
    const viewer = await sessionCookie(db, viewerId);
    expect((await call("GET", "/api/auth/me", viewer)).statusCode).toBe(200);
    const res = await call("PATCH", `/api/users/${viewerId}`, admin, {
      isActive: false,
      version: 1,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.isActive).toBe(false);
    const left = await db
      .selectFrom("sessions")
      .select("user_id")
      .where("user_id", "=", viewerId)
      .execute();
    expect(left).toHaveLength(0);
    expect((await call("GET", "/api/auth/me", viewer)).statusCode).toBe(401);
    // and can be activated again
    const back = await call("PATCH", `/api/users/${viewerId}`, admin, {
      isActive: true,
      version: 2,
    });
    expect(back.json().user).toMatchObject({ isActive: true, version: 3 });
  });

  test("ADR-009 a stale version → 409 version_conflict and nothing changes", async () => {
    await call("PATCH", `/api/users/${viewerId}`, admin, { fullName: "First", version: 1 });
    const res = await call("PATCH", `/api/users/${viewerId}`, admin, {
      fullName: "Second",
      version: 1,
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().code).toBe("version_conflict");
    expect(await versionOf(viewerId)).toBe(2);
  });

  test("AC-02.4 an Admin cannot change their own role or deactivate themselves; own name is allowed", async () => {
    for (const change of [{ role: "viewer" }, { isActive: false }]) {
      const res = await call("PATCH", `/api/users/${adminId}`, admin, { ...change, version: 1 });
      expect(res.statusCode).toBe(422);
      expect(res.json().code).toBe("self_change_forbidden");
    }
    const ok = await call("PATCH", `/api/users/${adminId}`, admin, {
      fullName: "Ali S.",
      version: 1,
    });
    expect(ok.statusCode).toBe(200);
  });

  test("AC-02.5 two Admins demoting each other at the same moment: exactly one succeeds", async () => {
    const secondId = await seedUser(db, "Second.Admin", "admin");
    const second = await sessionCookie(db, secondId);
    const [a, b] = await Promise.all([
      call("PATCH", `/api/users/${secondId}`, admin, { role: "viewer", version: 1 }),
      call("PATCH", `/api/users/${adminId}`, second, { role: "viewer", version: 1 }),
    ]);
    const statuses = [a.statusCode, b.statusCode].sort();
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    const refused = [a, b].find((r) => r.statusCode !== 200)!;
    expect([403, 422]).toContain(refused.statusCode);
    if (refused.statusCode === 422) expect(refused.json().code).toBe("last_admin");
    const admins = await db
      .selectFrom("users")
      .select("id")
      .where("role", "=", "admin")
      .where("is_active", "=", true)
      .execute();
    expect(admins).toHaveLength(1);
  });

  test("AC-02.3 password reset: old password fails, new works, old session ends; logged without the password", async () => {
    const viewer = await sessionCookie(db, viewerId);
    const res = await call("POST", `/api/users/${viewerId}/password`, admin, {
      password: "Brand-New-Pass-56",
    });
    expect(res.statusCode).toBe(204);
    expect((await login("viewer.one", PASSWORD)).statusCode).toBe(401);
    expect((await login("viewer.one", "Brand-New-Pass-56")).statusCode).toBe(200);
    expect((await call("GET", "/api/auth/me", viewer)).statusCode).toBe(401);
    expect(await versionOf(viewerId)).toBe(2);
    expect(logs.text()).toContain('"event":"user.password_reset"');
    expect(logs.text()).not.toContain("Brand-New-Pass-56");
  });

  test("AC-02.3 reset is refused for self, for a weak or username-equal password, and 404 for an unknown user", async () => {
    const self = await call("POST", `/api/users/${adminId}/password`, admin, {
      password: "Brand-New-Pass-56",
    });
    expect([self.statusCode, self.json().code]).toEqual([422, "self_change_forbidden"]);
    const weak = await call("POST", `/api/users/${viewerId}/password`, admin, {
      password: "short",
    });
    expect(weak.statusCode).toBe(422);
    const longId = await seedUser(db, "long.username.x", "viewer");
    const equal = await call("POST", `/api/users/${longId}/password`, admin, {
      password: "long.username.x",
    });
    expect([equal.statusCode, equal.json().code]).toEqual([422, "validation"]);
    const missing = await call(
      "POST",
      "/api/users/00000000-0000-4000-8000-000000000000/password",
      admin,
      { password: "Brand-New-Pass-56" },
    );
    expect(missing.statusCode).toBe(404);
    const unknownPatch = await call(
      "PATCH",
      "/api/users/00000000-0000-4000-8000-000000000000",
      admin,
      { fullName: "x", version: 1 },
    );
    expect(unknownPatch.statusCode).toBe(404);
  });

  test("AC-02.6 there is no route that deletes an account", async () => {
    expect(
      app.routeRoles.filter((r) => r.method === "DELETE" && r.url.startsWith("/api/users")),
    ).toEqual([]);
    const res = await call("DELETE", `/api/users/${viewerId}`, admin);
    expect(res.statusCode).toBe(404);
    expect(await versionOf(viewerId)).toBe(1);
  });

  test("AC-02.8 account creation is logged with actor and target, no password", async () => {
    const res = await call("POST", "/api/users", admin, {
      username: "logged.user",
      fullName: "L",
      role: "viewer",
      password: "Logged-Pass-789",
    });
    const line = logs
      .text()
      .split("\n")
      .find((l) => l.includes('"event":"user.created"'));
    expect(line).toContain(`"targetId":"${res.json().user.id}"`);
    expect(line).toContain(`"actorId":"${adminId}"`);
    expect(logs.text()).not.toContain("Logged-Pass-789");
  });

  // ---- Codex security review of T-05 (2026-12-21) ----

  test("review #4 self password reset is refused whatever the UUID letter case", async () => {
    const res = await call("POST", `/api/users/${adminId.toUpperCase()}/password`, admin, {
      password: "Brand-New-Pass-56",
    });
    expect([res.statusCode, res.json().code]).toEqual([422, "self_change_forbidden"]);
  });

  test("review #6 role change, deactivation and activation log their own security events (PS §10)", async () => {
    await call("PATCH", `/api/users/${viewerId}`, admin, { role: "admin", version: 1 });
    await call("PATCH", `/api/users/${viewerId}`, admin, { isActive: false, version: 2 });
    await call("PATCH", `/api/users/${viewerId}`, admin, { isActive: true, version: 3 });
    await call("PATCH", `/api/users/${viewerId}`, admin, { fullName: "Only Name", version: 4 });
    const events = logs
      .text()
      .split("\n")
      .filter((l) => l.includes('"event":"user.'))
      .map((l) => JSON.parse(l) as { event: string; actorId: string; targetId: string });
    expect(events.map((e) => e.event)).toEqual([
      "user.updated",
      "user.role_changed",
      "user.updated",
      "user.deactivated",
      "user.updated",
      "user.activated",
      "user.updated",
    ]);
    expect(events.every((e) => e.actorId === adminId && e.targetId === viewerId)).toBe(true);
  });
});
