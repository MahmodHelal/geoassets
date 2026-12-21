import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.ts";
import { createTestDb, resetTestDatabase } from "../../src/db/seed/reset.ts";
import { hashToken } from "../../src/modules/auth/service.ts";
import type { RouteRole } from "../../src/platform/routes.ts";
import { testConfig } from "../platform/helpers.ts";
import { dbUnavailableReason, type TestDb } from "../support/db.ts";

/**
 * T-06 authorization matrix (BRL-01, PS §6.1). Every registered /api route must
 * have an entry here; each is called as anonymous, viewer and admin and the
 * status is checked against the route's declared role. Later API tasks add
 * their routes to this table (a missing entry fails the build).
 */
const NO_ID = "00000000-0000-4000-8000-000000000000";
type Entry = { role: RouteRole; url?: string; body?: unknown };
const expectations: Record<string, Entry> = {
  "GET /api/health": { role: "public" },
  "GET /api/docs/openapi.json": { role: "any" },
  "POST /api/auth/login": {
    role: "public",
    body: { username: "nobody.here", password: "Not-A-Real-Pass-1" },
  },
  "POST /api/auth/logout": { role: "any" },
  "GET /api/auth/me": { role: "any" },
  "GET /api/users": { role: "admin" },
  "POST /api/users": { role: "admin", body: {} },
  "PATCH /api/users/:id": {
    role: "admin",
    url: "/api/users/00000000-0000-4000-8000-000000000000",
    body: { version: 1 },
  },
  "POST /api/users/:id/password": {
    role: "admin",
    url: "/api/users/00000000-0000-4000-8000-000000000000/password",
    body: { password: "Matrix-Password-1" },
  },
  "GET /api/categories": { role: "any" },
  "POST /api/categories": { role: "admin", body: {} },
  "PATCH /api/categories/:id": { role: "admin", url: `/api/categories/${NO_ID}`, body: {} },
  "DELETE /api/categories/:id": { role: "admin", url: `/api/categories/${NO_ID}` },
  "POST /api/assets": { role: "admin", body: {} },
  "GET /api/assets": { role: "any" },
  "GET /api/assets/:id": { role: "any", url: `/api/assets/${NO_ID}` },
  "GET /api/assets/:id/photo": { role: "any", url: `/api/assets/${NO_ID}/photo` },
  "PATCH /api/assets/:id": { role: "admin", url: `/api/assets/${NO_ID}`, body: {} },
  "DELETE /api/assets/:id": { role: "admin", url: `/api/assets/${NO_ID}` },
  "GET /api/dashboard": { role: "any" },
};

const reason = await dbUnavailableReason("T-06 authorization matrix");
const ORIGIN = "http://localhost:8080";

describe.skipIf(Boolean(reason))("T-06 authorization matrix", () => {
  let db: TestDb;
  let app: FastifyInstance;
  const ids: Record<"viewer" | "admin", string> = { viewer: "", admin: "" };

  beforeAll(async () => {
    db = createTestDb();
    await resetTestDatabase(db);
    for (const role of ["viewer", "admin"] as const) {
      const row = await db
        .insertInto("users")
        .values({
          username: `matrix.${role}`,
          full_name: `Matrix ${role}`,
          role,
          password_hash: "unused-in-matrix",
        })
        .returning("id")
        .executeTakeFirstOrThrow();
      ids[role] = row.id;
    }
    app = await buildApp(testConfig({ LOG_LEVEL: "silent" }), { db });
    await app.ready();
  });
  afterAll(async () => {
    await app?.close();
    await db?.destroy();
  });

  /** A fresh session per call, so routes such as logout cannot affect the next call. */
  async function cookieFor(who: "anonymous" | "viewer" | "admin") {
    if (who === "anonymous") return undefined;
    const token = randomBytes(32).toString("base64url");
    await db
      .insertInto("sessions")
      .values({
        token_hash: hashToken(token),
        user_id: ids[who],
        expires_at: new Date(Date.now() + 3_600_000),
      })
      .execute();
    return `ga_session=${token}`;
  }

  test("PS §6.1 every registered API route has an expectation entry, with the same role", () => {
    const registered = app.routeRoles.map((r) => `${r.method} ${r.url}`).sort();
    expect(registered).toEqual(Object.keys(expectations).sort());
    for (const r of app.routeRoles) expect(expectations[`${r.method} ${r.url}`]?.role).toBe(r.role);
  });

  for (const [key, entry] of Object.entries(expectations)) {
    const [method, path] = key.split(" ") as [string, string];
    const allowed: Record<RouteRole, Record<"anonymous" | "viewer" | "admin", number | "ok">> = {
      public: { anonymous: "ok", viewer: "ok", admin: "ok" },
      any: { anonymous: 401, viewer: "ok", admin: "ok" },
      admin: { anonymous: 401, viewer: 403, admin: "ok" },
    };
    for (const who of ["anonymous", "viewer", "admin"] as const) {
      const want = allowed[entry.role][who];
      test(`BRL-01 ${key} as ${who} → ${want === "ok" ? "allowed" : want}`, async () => {
        const cookie = await cookieFor(who);
        const res = await app.inject({
          method: method as "GET",
          url: entry.url ?? path,
          headers: { origin: ORIGIN, ...(cookie ? { cookie } : {}) },
          ...(entry.body === undefined ? {} : { payload: entry.body as object }),
        });
        // Access refusals carry these codes; a business 401 such as invalid_credentials is not one.
        const denial = { 401: "unauthenticated", 403: "forbidden" } as Record<number, string>;
        const code = res.headers["content-type"]?.toString().includes("json")
          ? res.json()?.code
          : undefined;
        const denied = denial[res.statusCode] !== undefined && denial[res.statusCode] === code;
        if (want === "ok") expect(denied, `${res.statusCode} ${code}`).toBe(false);
        else expect([res.statusCode, code]).toEqual([want, denial[want]]);
      });
    }
  }
});
