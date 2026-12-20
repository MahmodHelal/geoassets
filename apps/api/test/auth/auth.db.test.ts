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
});
