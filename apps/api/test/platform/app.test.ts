import { z } from "zod";
import { afterEach, describe, expect, test } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp, type AppModule } from "../../src/app.ts";
import { loadConfig } from "../../src/platform/config.ts";
import { captureStream, testConfig, webDist } from "./helpers.ts";

let app: FastifyInstance | undefined;
afterEach(async () => {
  await app?.close();
  app = undefined;
});

const echoModule: AppModule = async (api) => {
  api.post(
    "/api/test/echo",
    {
      config: { role: "public" },
      schema: {
        body: z
          .object({
            name: z.string().max(3),
            from: z.string().optional(),
            to: z.string().optional(),
          })
          .refine((b) => !b.from || !b.to || b.from <= b.to, {
            error: "invalid_date_range",
            path: ["to"],
          }),
      },
    },
    async (request) => {
      request.log.info({ password: "Secret-Password-123", cookie: "ga_session=abc" }, "echo");
      return { ok: true };
    },
  );
  api.get("/api/test/protected", { config: { role: "any" } }, async () => ({ ok: true }));
};

describe("T-04 config", () => {
  test("PS §13 config refuses a missing DATABASE_URL", () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });
});

describe("T-04 routes and errors", () => {
  test("PS §6.1 a route without config.role makes buildApp fail", async () => {
    const noRole: AppModule = async (api) => {
      api.get("/api/test/no-role", async () => ({ ok: true }));
    };
    await expect(
      (async () => {
        app = await buildApp(testConfig(), { modules: [noRole] });
        await app.ready();
      })(),
    ).rejects.toThrow(/config\.role/);
  });

  test("PS §6.1 a protected route without a session is denied (default deny)", async () => {
    app = await buildApp(testConfig(), { modules: [echoModule] });
    const res = await app.inject({ method: "GET", url: "/api/test/protected" });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ status: 401, code: "unauthenticated" });
  });

  test("PS §5.1 unknown API route returns problem+json 404", async () => {
    app = await buildApp(testConfig());
    const res = await app.inject({ method: "GET", url: "/api/does-not-exist" });
    expect(res.statusCode).toBe(404);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    expect(res.json()).toMatchObject({ status: 404, code: "not_found" });
  });

  test("PS §5.1 Zod failure returns 422 validation with errors[]", async () => {
    app = await buildApp(testConfig(), { modules: [echoModule] });
    const res = await app.inject({
      method: "POST",
      url: "/api/test/echo",
      headers: { origin: "http://localhost:8080" },
      payload: { name: "toolong" },
    });
    expect(res.statusCode).toBe(422);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    const body = res.json();
    expect(body).toMatchObject({ status: 422, code: "validation" });
    expect(body.errors).toEqual([expect.objectContaining({ field: "name", code: "too_big" })]);
  });

  test("PS §5.2 a business refinement code becomes the problem code (invalid_date_range)", async () => {
    app = await buildApp(testConfig(), { modules: [echoModule] });
    const res = await app.inject({
      method: "POST",
      url: "/api/test/echo",
      headers: { origin: "http://localhost:8080" },
      payload: { name: "ab", from: "2026-12-10", to: "2026-12-01" },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json()).toMatchObject({
      code: "invalid_date_range",
      errors: [{ field: "to", code: "invalid_date_range" }],
    });
  });
});

describe("T-04 logs", () => {
  test("PS §10 logs redact password and cookie values", async () => {
    const out = captureStream();
    app = await buildApp(testConfig({ LOG_LEVEL: "info" }), {
      modules: [echoModule],
      logStream: out.stream,
    });
    await app.inject({
      method: "POST",
      url: "/api/test/echo",
      payload: { name: "ab" },
      headers: {
        origin: "http://localhost:8080",
        cookie: "ga_session=topsecret",
        authorization: "Bearer topsecret",
      },
    });
    const text = out.text();
    expect(text).toContain('"msg":"echo"');
    expect(text).not.toContain("Secret-Password-123");
    expect(text).not.toContain("topsecret");
    expect(text).not.toContain("ga_session=abc");
    expect(text).toMatch(/"route":"\/api\/test\/echo"/);
    expect(text).toMatch(/"status":200/);
  });
});

describe("T-04 headers and static web app", () => {
  test("ADR-007 CSP allows images only from self, data: and the tile host", async () => {
    app = await buildApp(testConfig());
    const res = await app.inject({ method: "GET", url: "/api/health" });
    const csp = String(res.headers["content-security-policy"]);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/img-src 'self' data: https:\/\/tile\.openstreetmap\.org/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    // B-70: OpenStreetMap blocks map tiles requested without a referrer; only the origin is sent.
    expect(res.headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  });

  test("PS §1 SPA fallback serves index.html for app paths but never for /api", async () => {
    app = await buildApp(testConfig({ WEB_DIST: webDist() }));
    const page = await app.inject({
      method: "GET",
      url: "/assets/map",
      headers: { accept: "text/html" },
    });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("<title>GeoAssets</title>");
    const api = await app.inject({
      method: "GET",
      url: "/api/unknown",
      headers: { accept: "text/html" },
    });
    expect(api.statusCode).toBe(404);
    expect(api.headers["content-type"]).toMatch(/application\/problem\+json/);
  });
});

describe("T-04 health and OpenAPI", () => {
  test("PS §13 health returns 503 problem+json when the database is down", async () => {
    app = await buildApp(testConfig());
    const res = await app.inject({ method: "GET", url: "/api/health" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toMatchObject({ status: 503, code: "service_unavailable" });
  });

  test("PS §5 the OpenAPI document lists the health route", async () => {
    app = await buildApp(testConfig());
    await app.ready();
    const doc = app.swagger() as { openapi: string; paths: Record<string, unknown> };
    expect(doc.openapi).toMatch(/^3\./);
    expect(doc.paths["/api/health"]).toBeDefined();
  });
});
