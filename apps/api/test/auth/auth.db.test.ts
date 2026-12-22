import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp, modules, type AppModule } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { hashPassword } from "../../src/modules/auth/passwords.ts";
import { captureStream, testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";

const reason = await dbUnavailableReason("T-05 auth tests");
const ORIGIN = "http://localhost:8080";
const PASSWORD = "Correct-Horse-12";

const probe: AppModule = (api) => {
  api.get("/api/test/any", { config: { role: "any" } }, async (request) => ({
    userId: request.userId,
  }));
  api.get("/api/test/admin", { config: { role: "admin" } }, async () => ({ ok: true }));
  api.post("/api/test/any", { config: { role: "any" } }, async () => ({ ok: true }));
};

describe.skipIf(Boolean(reason))("T-05 authentication and sessions", () => {
  let db: TestDb;
  let app: FastifyInstance;
  let clock: Date;
  let log: ReturnType<typeof captureStream>;

  const login = (username: string, password: string, ip = "10.0.0.1") =>
    app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers: { origin: ORIGIN },
      payload: { username, password },
      remoteAddress: ip,
    });
  const cookieOf = (res: Awaited<ReturnType<typeof login>>) => {
    const c = res.cookies.find((x) => x.name === "ga_session");
    return c ? `ga_session=${c.value}` : "";
  };
  const get = (url: string, cookie: string) =>
    app.inject({ method: "GET", url, headers: { cookie } });
  const minutes = (n: number) => (clock = new Date(clock.getTime() + n * 60_000));

  async function addUser(username: string, role: "admin" | "viewer", isActive = true) {
    return db
      .insertInto("users")
      .values({
        username,
        full_name: `Test ${username}`,
        role,
        is_active: isActive,
        password_hash: await hashPassword(PASSWORD),
      })
      .returning("id")
      .executeTakeFirstOrThrow();
  }

  beforeAll(async () => {
    db = createTestDb();
  });
  afterAll(async () => db.destroy());

  beforeEach(async () => {
    await app?.close();
    await resetTestDatabase(db);
    clock = new Date("2026-12-20T08:00:00Z");
    log = captureStream();
    app = await buildApp(testConfig({ LOG_LEVEL: "info" }), {
      db,
      now: () => clock,
      modules: [...modules, probe],
      logStream: log.stream,
    });
    await addUser("Ali.Saleh", "admin");
    await addUser("viewer.one", "viewer");
    await addUser("Inactive.User", "viewer", false);
  });

  test("AC-01.1 anonymous request to a protected route → 401", async () => {
    const res = await get("/api/test/any", "");
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ code: "unauthenticated" });
  });

  test("AC-01.2 sign-in sets an HttpOnly, SameSite=Strict session cookie and returns the user", async () => {
    const res = await login("Ali.Saleh", PASSWORD);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      user: { username: "Ali.Saleh", role: "admin", fullName: "Test Ali.Saleh" },
    });
    const cookie = res.cookies.find((c) => c.name === "ga_session");
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Strict", path: "/" });
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    const me = await get("/api/auth/me", cookieOf(res));
    expect(me.json()).toEqual({
      id: expect.any(String),
      username: "Ali.Saleh",
      fullName: "Test Ali.Saleh",
      role: "admin",
    });
  });

  test("ADR-008 only the SHA-256 of the token is stored", async () => {
    const res = await login("Ali.Saleh", PASSWORD);
    const token = res.cookies.find((c) => c.name === "ga_session")!.value;
    const rows = await db.selectFrom("sessions").select("token_hash").execute();
    expect(rows).toHaveLength(1);
    expect(rows[0].token_hash.length).toBe(32);
    expect(rows[0].token_hash.toString("utf8")).not.toContain(token);
  });

  test("AC-01.3 inactive account → 403 account_inactive only with the correct password", async () => {
    expect((await login("Inactive.User", PASSWORD)).json()).toMatchObject({
      status: 403,
      code: "account_inactive",
    });
    expect((await login("Inactive.User", "Wrong-Password-1")).json()).toMatchObject({
      status: 401,
      code: "invalid_credentials",
    });
  });

  test("AC-01.4 wrong password and unknown user share 401 invalid_credentials and are logged", async () => {
    const wrong = await login("Ali.Saleh", "Wrong-Password-1");
    const unknown = await login("nobody.here", "Wrong-Password-1");
    expect(wrong.statusCode).toBe(401);
    expect(unknown.json()).toEqual(wrong.json());
    expect(log.text()).toMatch(/"event":"auth.login_failed"/);
    expect(log.text()).not.toContain("Wrong-Password-1");
  });

  test("AC-01.5 after sign-out the old cookie is refused", async () => {
    const cookie = cookieOf(await login("Ali.Saleh", PASSWORD));
    const out = await app.inject({
      method: "POST",
      url: "/api/auth/logout",
      headers: { cookie, origin: ORIGIN },
    });
    expect(out.statusCode).toBe(204);
    expect((await get("/api/test/any", cookie)).statusCode).toBe(401);
    expect(log.text()).toMatch(/"event":"auth.logout"/);
  });

  test("AC-01.6 username ignores case, password does not", async () => {
    expect((await login("ali.saleh", PASSWORD)).statusCode).toBe(200);
    expect((await login("ali.saleh", PASSWORD.toLowerCase())).statusCode).toBe(401);
  });

  test("ADR-008 the 6th failure for one username within 15 minutes → 429, even with the right password", async () => {
    for (let i = 0; i < 5; i++)
      expect((await login("Ali.Saleh", "Wrong-Password-1")).statusCode).toBe(401);
    const sixth = await login("Ali.Saleh", PASSWORD);
    expect(sixth.statusCode).toBe(429);
    expect(sixth.json()).toMatchObject({ code: "too_many_attempts" });
    expect(log.text()).toMatch(/"event":"auth.blocked"/);
    minutes(16);
    expect((await login("Ali.Saleh", PASSWORD)).statusCode).toBe(200);
  });

  test("DEC-78 50 usernames failing once from one IP are not blocked by the IP limit", async () => {
    for (let i = 0; i < 50; i++) {
      const res = await login(`user.${i}`, "Wrong-Password-1", "192.168.1.10");
      expect(res.statusCode).toBe(401);
    }
    expect((await login("Ali.Saleh", PASSWORD, "192.168.1.10")).statusCode).toBe(200);
  });

  test("B-39 / DEC-78 behind the HTTPS proxy the limit counts each device, not the proxy", async () => {
    await app.close();
    app = await buildApp(testConfig({ TRUST_PROXY: "uniquelocal" }), { db, now: () => clock });
    const fail100 = (ip: string) =>
      db
        .insertInto("login_failures")
        .values(
          Array.from({ length: 100 }, (_, i) => ({ username_ci: `x${i}`, ip, failed_at: clock })),
        )
        .execute();
    await fail100("192.168.1.10");
    await fail100("203.0.113.9");
    const via = (peer: string, client: string) =>
      app.inject({
        method: "POST",
        url: "/api/auth/login",
        headers: { origin: ORIGIN, "x-forwarded-for": client },
        payload: { username: "ali.saleh", password: PASSWORD },
        remoteAddress: peer,
      });
    expect((await via("172.18.0.5", "192.168.1.20")).statusCode).toBe(200); // another device
    expect((await via("172.18.0.5", "192.168.1.10")).statusCode).toBe(429); // the blocked device
    expect((await via("203.0.113.9", "192.168.1.20")).statusCode).toBe(429); // header not trusted
  });

  test("DEC-78 successful sign-ins are not counted against the IP", async () => {
    for (let i = 0; i < 3; i++)
      expect((await login("Ali.Saleh", PASSWORD, "192.168.1.20")).statusCode).toBe(200);
    expect(await db.selectFrom("login_failures").select("id").execute()).toHaveLength(0);
  });

  test("ADR-008 session ends after 60 idle minutes", async () => {
    const cookie = cookieOf(await login("Ali.Saleh", PASSWORD));
    minutes(59);
    expect((await get("/api/test/any", cookie)).statusCode).toBe(200);
    minutes(61);
    expect((await get("/api/test/any", cookie)).statusCode).toBe(401);
  });

  test("ADR-008 session ends 12 hours after sign-in even when active", async () => {
    const cookie = cookieOf(await login("Ali.Saleh", PASSWORD));
    for (let i = 0; i < 23; i++) {
      minutes(30);
      expect((await get("/api/test/any", cookie)).statusCode).toBe(200);
    }
    minutes(31);
    expect((await get("/api/test/any", cookie)).statusCode).toBe(401);
  });

  test("BRL-23 a deactivated user's open session → 401 on the next request, and the sessions are deleted", async () => {
    const cookie = cookieOf(await login("viewer.one", PASSWORD));
    await db
      .updateTable("users")
      .set({ is_active: false })
      .where("username", "=", "viewer.one")
      .execute();
    expect((await get("/api/test/any", cookie)).statusCode).toBe(401);
    expect(await db.selectFrom("sessions").select("user_id").execute()).toHaveLength(0);
  });

  test("BRL-23 a role change applies at the next request", async () => {
    const cookie = cookieOf(await login("Ali.Saleh", PASSWORD));
    expect((await get("/api/test/admin", cookie)).statusCode).toBe(200);
    await db
      .updateTable("users")
      .set({ role: "viewer" })
      .where("username", "=", "Ali.Saleh")
      .execute();
    const res = await get("/api/test/admin", cookie);
    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ code: "forbidden" });
    expect(log.text()).toMatch(/"event":"access.denied"/);
  });

  test("PS §6.1 a viewer is refused an admin route with 403", async () => {
    const cookie = cookieOf(await login("viewer.one", PASSWORD));
    expect((await get("/api/test/admin", cookie)).statusCode).toBe(403);
  });

  test("ADR-008 a POST with a foreign or missing Origin → 403", async () => {
    const cookie = cookieOf(await login("Ali.Saleh", PASSWORD));
    const foreign = await app.inject({
      method: "POST",
      url: "/api/test/any",
      headers: { cookie, origin: "https://evil.example" },
    });
    expect(foreign.statusCode).toBe(403);
    const missing = await app.inject({ method: "POST", url: "/api/test/any", headers: { cookie } });
    expect(missing.statusCode).toBe(403);
    const same = await app.inject({
      method: "POST",
      url: "/api/test/any",
      headers: { cookie, origin: ORIGIN },
    });
    expect(same.statusCode).toBe(200);
  });

  test("PS §10 a successful sign-in is logged without password or token", async () => {
    const res = await login("Ali.Saleh", PASSWORD);
    const token = res.cookies.find((c) => c.name === "ga_session")!.value;
    expect(log.text()).toMatch(/"event":"auth.login_succeeded"/);
    expect(log.text()).not.toContain(PASSWORD);
    expect(log.text()).not.toContain(token);
  });

  // ---- Codex security review of T-05 (2026-12-21) ----

  test("review #1 a sign-in that races a password reset never leaves a session", async () => {
    const { id } = await db
      .selectFrom("users")
      .select("id")
      .where("username", "=", "viewer.one")
      .executeTakeFirstOrThrow();
    const adminCookie = cookieOf(await login("Ali.Saleh", PASSWORD, "10.0.0.9"));
    for (let i = 0; i < 6; i++) {
      await db
        .updateTable("users")
        .set({ password_hash: await hashPassword(PASSWORD) })
        .where("id", "=", id)
        .execute();
      await db.deleteFrom("sessions").where("user_id", "=", id).execute();
      await db.deleteFrom("login_failures").execute();
      await Promise.all([
        login("viewer.one", PASSWORD, `10.0.1.${i}`),
        app.inject({
          method: "POST",
          url: `/api/users/${id}/password`,
          headers: { origin: ORIGIN, cookie: adminCookie },
          payload: { password: `Brand-New-Pass-${i}0` },
        }),
      ]);
      const left = await db
        .selectFrom("sessions")
        .select("user_id")
        .where("user_id", "=", id)
        .execute();
      expect(left, `round ${i}`).toHaveLength(0);
    }
  });

  test("review #2 parallel wrong passwords for one username: at most 5 are checked, the rest → 429", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        login("Ali.Saleh", `Wrong-Password-${i}x`, `10.0.2.${i}`),
      ),
    );
    const checked = results.filter((r) => r.statusCode === 401).length;
    expect(checked).toBeLessThanOrEqual(5);
    expect(results.every((r) => [401, 429].includes(r.statusCode))).toBe(true);
    const recorded = await db
      .selectFrom("login_failures")
      .select("id")
      .where("username_ci", "=", "ali.saleh")
      .execute();
    expect(recorded.length).toBeLessThanOrEqual(5);
  });

  test("review #3 the block lasts 15 minutes from the 5th failure, even when failures were spread", async () => {
    for (const gap of [0, 4, 4, 4, 2]) {
      minutes(gap); // failures at 0, 4, 8, 12, 14
      expect((await login("Ali.Saleh", "Wrong-Password-1")).statusCode).toBe(401);
    }
    minutes(2); // 16: the first failure has left the window, the block has not ended
    expect((await login("Ali.Saleh", PASSWORD)).statusCode).toBe(429);
    minutes(12.5); // 28.5
    expect((await login("Ali.Saleh", PASSWORD)).statusCode).toBe(429);
    minutes(1); // 29.5 > 14 + 15
    expect((await login("Ali.Saleh", PASSWORD)).statusCode).toBe(200);
  });

  test("review #7 a refused sign-in of an inactive account counts as a failure", async () => {
    expect((await login("Inactive.User", PASSWORD)).statusCode).toBe(403);
    const rows = await db.selectFrom("login_failures").select("username_ci").execute();
    expect(rows).toEqual([{ username_ci: "inactive.user" }]);
  });

  test("review #5 the cookie is Secure unless the origin host is exactly localhost over http", async () => {
    for (const [origin, secure] of [
      ["http://localhost:8080", false],
      ["http://localhost.example.org", true],
      ["https://assets.example.org", true],
    ] as const) {
      const other = await buildApp(testConfig({ LOG_LEVEL: "silent", APP_ORIGIN: origin }), { db });
      const res = await other.inject({
        method: "POST",
        url: "/api/auth/login",
        headers: { origin },
        payload: { username: "Ali.Saleh", password: PASSWORD },
      });
      await other.close();
      expect(res.statusCode).toBe(200);
      expect(Boolean(res.cookies.find((c) => c.name === "ga_session")?.secure), origin).toBe(
        secure,
      );
    }
  });
});
