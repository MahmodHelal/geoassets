import { describe, expect, test, vi } from "vitest";
import { ApiError, createApi } from "../../src/shared/api.ts";
import { errorText } from "../../src/shared/errors.ts";
import { createI18n } from "../../src/shared/i18n/index.ts";

/** T-15 — PS §5.2 / §9: API client. */
const reply = (status: number, body?: unknown, type = "application/json") =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "content-type": type },
  });

describe("api client", () => {
  test("sends the session cookie and JSON, returns the parsed body", async () => {
    const fetchImpl = vi.fn(async () => reply(200, { ok: 1 }));
    const api = createApi({ fetchImpl });
    expect(await api("/api/x", { method: "POST", json: { a: 1 } })).toEqual({ ok: 1 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/x");
    expect(init.credentials).toBe("same-origin");
    expect(new Headers(init.headers).get("content-type")).toBe("application/json");
    expect(init.body).toBe('{"a":1}');
  });

  test("problem+json becomes a typed ApiError with its extra fields", async () => {
    const body = { type: "about:blank", status: 409, code: "nearby_assets", nearby: [{ id: "a" }] };
    const api = createApi({ fetchImpl: async () => reply(409, body, "application/problem+json") });
    const err = await api("/api/assets", { method: "POST" }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 409,
      code: "nearby_assets",
      body: { nearby: [{ id: "a" }] },
    });
  });

  test("401 unauthenticated calls the sign-in redirect; 401 invalid_credentials does not", async () => {
    const onUnauthenticated = vi.fn();
    const api = createApi({
      onUnauthenticated,
      fetchImpl: async (url) =>
        reply(401, {
          status: 401,
          code: String(url).includes("login") ? "invalid_credentials" : "unauthenticated",
        }),
    });
    await api("/api/auth/login", { method: "POST" }).catch(() => {});
    expect(onUnauthenticated).not.toHaveBeenCalled();
    await api("/api/assets").catch(() => {});
    expect(onUnauthenticated).toHaveBeenCalledOnce();
  });

  test("204 returns undefined; a network failure becomes code network", async () => {
    expect(
      await createApi({ fetchImpl: async () => new Response(null, { status: 204 }) })("/api/x"),
    ).toBeUndefined();
    const err = await createApi({
      fetchImpl: async () => Promise.reject(new TypeError("Failed to fetch")),
    })("/api/x").catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 0, code: "network" });
  });
});

test("PS §8 a known code shows its message; an unknown code shows the generic message with the code", () => {
  const { t } = createI18n("en");
  expect(errorText(t, new ApiError(409, "category_in_use"))).toBe(
    "Used by assets — cannot be deleted.",
  );
  expect(errorText(t, new ApiError(500, "http_500"))).toBe(
    "Something went wrong (code: http_500).",
  );
  expect(errorText(t, new Error("x"))).toBe("Something went wrong (code: unknown).");
});
