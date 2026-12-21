import { randomUUID } from "node:crypto";
import { request as pwRequest, type Page } from "@playwright/test";
import { API_ORIGIN, E2E_PASSWORD } from "./env.ts";

/** Synthetic assets for the list/map tests, created once per run through the API. */
export const XSS_NAME = `"><img src=x onerror=alert(1)>`;
export const seedCategories = [
  { nameAr: "حديقة", nameEn: "Park" },
  { nameAr: "مدرسة", nameEn: "School" },
  { nameAr: "مسجد", nameEn: "Mosque" },
];
export const seedAssets = [
  { name: "حديقة الملز", cat: 0, status: "good", latitude: 24.664, longitude: 46.736 },
  { name: "حديقة السلام", cat: 0, status: "needs_maintenance", latitude: 24.63, longitude: 46.7 },
  { name: "مدرسة الأمل", cat: 1, status: "out_of_service", latitude: 21.5433, longitude: 39.1728 },
  { name: "Al Noor School", cat: 1, status: "good", latitude: 26.4207, longitude: 50.0888 },
  { name: XSS_NAME, cat: 0, status: "good", latitude: 24.4686, longitude: 39.6142 },
  { name: "حديقه الورود", cat: 0, status: "good", latitude: 18.2164, longitude: 42.5053 },
] as const;

export async function adminApi() {
  const api = await pwRequest.newContext({
    baseURL: API_ORIGIN,
    extraHTTPHeaders: { origin: API_ORIGIN },
  });
  const login = await api.post("/api/auth/login", {
    data: { username: "e2e.admin", password: E2E_PASSWORD },
  });
  if (!login.ok()) throw new Error(`seed login ${login.status()}`);
  return api;
}

/** A throw-away asset (with a PNG photo) for tests that change data, so the seed stays as it is. */
export async function createScratchAsset(name: string, categoryId?: string) {
  const api = await adminApi();
  try {
    const cats = (await (await api.get("/api/categories")).json()) as {
      id: string;
      nameEn: string;
    }[];
    const data = {
      name,
      categoryId: categoryId ?? cats.find((c) => c.nameEn === "Mosque")!.id,
      status: "needs_maintenance",
      notes: "ملاحظة تجريبية",
      latitude: Number((24.75 + Math.random() * 0.1).toFixed(6)),
      longitude: Number((46.6 + Math.random() * 0.1).toFixed(6)),
    };
    const res = await api.post("/api/assets", {
      headers: { "idempotency-key": randomUUID() },
      multipart: {
        data: JSON.stringify(data),
        photo: { name: "p.png", mimeType: "image/png", buffer: BLANK_PNG },
      },
    });
    if (!res.ok()) throw new Error(`scratch asset ${res.status()} ${await res.text()}`);
    return (await res.json()).asset as { id: string; number: number };
  } finally {
    await api.dispose();
  }
}

/** A throw-away category with unique names (tests that change categories leave the seed alone). */
export async function createScratchCategory(tag: string) {
  const api = await adminApi();
  try {
    const n = `${tag}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const res = await api.post("/api/categories", {
      data: { nameAr: `تصنيف ${n}`, nameEn: `Category ${n}` },
    });
    if (!res.ok()) throw new Error(`scratch category ${res.status()} ${await res.text()}`);
    return (await res.json()).category as {
      id: string;
      nameAr: string;
      nameEn: string;
      version: number;
    };
  } finally {
    await api.dispose();
  }
}

/** Deletes scratch categories; one still used by an asset stays (409), the next run resets the database. */
export async function deleteCategories(ids: string[]) {
  const api = await adminApi();
  try {
    for (const id of ids) await api.delete(`/api/categories/${id}`);
  } finally {
    await api.dispose();
  }
}

/** A throw-away account (accounts are never deleted; the next run resets the database). */
export async function createScratchUser(role: "admin" | "viewer" = "viewer") {
  const api = await adminApi();
  try {
    const username = `u.${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
    const res = await api.post("/api/users", {
      data: { username, fullName: `حساب تجريبي ${username}`, role, password: E2E_PASSWORD },
    });
    if (!res.ok()) throw new Error(`scratch user ${res.status()} ${await res.text()}`);
    return (await res.json()).user as {
      id: string;
      username: string;
      fullName: string;
      version: number;
    };
  } finally {
    await api.dispose();
  }
}

/** Removes scratch assets a test left behind (404 = already deleted by the test). */
export async function deleteAssets(ids: string[]) {
  const api = await adminApi();
  try {
    for (const id of ids) await api.delete(`/api/assets/${id}`);
  } finally {
    await api.dispose();
  }
}

export async function dashboardTotal() {
  const api = await adminApi();
  try {
    return ((await (await api.get("/api/dashboard")).json()) as { total: number }).total;
  } finally {
    await api.dispose();
  }
}

export async function ensureAssets() {
  const api = await adminApi();
  try {
    const existing = await (await api.get("/api/assets")).json();
    if (existing.total > 0) return;
    const ids: string[] = [];
    for (const c of seedCategories) {
      const res = await api.post("/api/categories", { data: c });
      if (!res.ok()) throw new Error(`seed category ${res.status()} ${await res.text()}`);
      ids.push((await res.json()).category.id);
    }
    for (const a of seedAssets) {
      const data = {
        name: a.name,
        categoryId: ids[a.cat],
        status: a.status,
        latitude: a.latitude,
        longitude: a.longitude,
      };
      const res = await api.post("/api/assets", {
        headers: { "idempotency-key": randomUUID() },
        multipart: { data: JSON.stringify(data) },
      });
      if (!res.ok()) throw new Error(`seed asset ${res.status()} ${await res.text()}`);
    }
  } finally {
    await api.dispose();
  }
}

/** Tests never call a tile provider (ADR-007): every tile is a blank local PNG. */
const BLANK_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
  "base64",
);
export async function blankTiles(page: Page) {
  await page.route(/tile\.openstreetmap\.org/, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: BLANK_PNG }),
  );
}
