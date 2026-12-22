/**
 * T-26 — performance test (NFR-01, NFR-02; PS §11; ADR-007; F-1 of DEC-94).
 *
 *   npm run perf            full run (about 6 minutes)
 *   PERF_DURATION=10 npm run perf   shorter autocannon run, for trying the script
 *
 * Builds the production bundle, loads 10,000 synthetic assets into a separate *_test database
 * (PERF_DATABASE_URL, default geoassets_perf_test on the local Docker PostGIS), starts the API with
 * the built web app and a local blank tile server, then measures:
 *   - page load to the app's data-ready attribute (sign-in, assets, dashboard), 10 runs each, desktop,
 *     and the same on a phone viewport with Chrome's "Fast 4G" throttling
 *   - search / filter: 20 mixed inputs, from input to the updated list and map
 *   - GET /api/assets (full set) with autocannon, 5 connections, 60 s → p95
 *   - sign-in and a ~5 MB photo upload, alone and 5 at once (thread-pool queuing check, F-1)
 * and writes docs/05-quality/perf-<date>.md. Exit code 1 when a target is missed.
 * Only processes this script starts are stopped.
 */
import { execSync, spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import os from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import autocannon from "autocannon";
import pg from "pg";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright-core";
import sharp from "sharp";
import ar from "../../apps/web/src/shared/i18n/ar.json" with { type: "json" };

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const PORT = 8090;
const TILE_PORT = 8099;
const ORIGIN = `http://localhost:${PORT}`;
const DB_URL =
  process.env.PERF_DATABASE_URL ??
  "postgresql://postgres:geoassets_local@localhost:5432/geoassets_perf_test";
const PASSWORD = "E2e-Local-Test-Pass-1"; // the seed-e2e test value; local *_test databases only
const ASSETS = 10_000;
const RUNS = 10;
const DURATION = Number(process.env.PERF_DURATION ?? 60);
const CHANNEL = process.env.PW_CHANNEL ?? "msedge";
const TARGET = { pageMs: 3000, searchMs: 2000, apiP95Ms: 1000 };
// Chrome DevTools "Fast 4G" preset (download 9 Mb/s, upload 1.5 Mb/s, 165 ms latency).
const FAST_4G = {
  offline: false,
  latency: 165,
  downloadThroughput: (9_000_000 / 8) * 0.9,
  uploadThroughput: (1_500_000 / 8) * 0.9,
};

const children: ChildProcess[] = [];
const photoDir = mkdtempSync(join(os.tmpdir(), "ga-perf-photos-"));
const log = (line: string) => console.log(`[perf] ${line}`);

// ---------- helpers ----------
const sorted = (xs: number[]) => [...xs].sort((a, b) => a - b);
const pct = (xs: number[], p: number) => {
  const s = sorted(xs);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]!;
};
const median = (xs: number[]) => pct(xs, 50);
const ms = (n: number) => `${Math.round(n).toLocaleString("en-US")} ms`;

function run(cmd: string, cwd: string, env: Record<string, string> = {}) {
  execSync(cmd, { cwd, stdio: "inherit", env: { ...process.env, ...env } });
}

function start(name: string, args: string[], cwd: string, env: Record<string, string>) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", "ignore", "inherit"],
  });
  children.push(child);
  log(`started ${name} (pid ${child.pid})`);
  return child;
}

async function waitFor(url: string, timeoutMs = 60_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`${url} did not answer in ${timeoutMs} ms`);
}

async function ensureDatabase() {
  const url = new URL(DB_URL);
  const name = decodeURIComponent(url.pathname.slice(1));
  if (!name.endsWith("_test")) throw new Error("PERF_DATABASE_URL must name a *_test database");
  url.pathname = "/postgres";
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) await client.query(`CREATE DATABASE "${name.replace(/"/g, "")}"`);
  } finally {
    await client.end();
  }
}

async function login(username: string) {
  const res = await fetch(`${ORIGIN}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`login ${username}: ${res.status}`);
  const cookie = res.headers.get("set-cookie")!.split(";")[0]!;
  return cookie;
}

async function timed<T>(fn: () => Promise<T>) {
  const t0 = performance.now();
  await fn();
  return performance.now() - t0;
}

// ---------- browser measurements ----------
async function newContext(browser: Browser, cookie: string | undefined, phone: boolean) {
  const ctx = await browser.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1366, height: 768 } },
  );
  await ctx.addInitScript(() => localStorage.setItem("ga.lang", "ar"));
  if (cookie) {
    const [name, value] = cookie.split("=") as [string, string];
    await ctx.addCookies([{ name, value, url: ORIGIN }]);
  }
  return ctx;
}

/** Navigation start → [data-ready=true], in a fresh context each run (empty cache). */
async function pageLoad(
  browser: Browser,
  path: string,
  cookie: string | undefined,
  phone: boolean,
) {
  const times: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const ctx: BrowserContext = await newContext(browser, cookie, phone);
    const page = await ctx.newPage();
    if (phone) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", FAST_4G);
    }
    await page.goto(`${ORIGIN}${path}`, { waitUntil: "commit" });
    await page.locator("[data-ready=true]").first().waitFor({ timeout: 30_000 });
    times.push(await page.evaluate(() => performance.now())); // ms since navigation start
    await ctx.close();
  }
  return times;
}

/** From the input to the updated list and map (debounce included: it is what the user waits). */
async function searchAndFilter(browser: Browser, cookie: string) {
  const ctx = await newContext(browser, cookie, false);
  const page: Page = await ctx.newPage();
  await page.goto(`${ORIGIN}/assets`);
  await page.locator("[data-ready=true]").waitFor({ timeout: 30_000 });
  const search = page.getByRole("searchbox", { name: ar.assets.search });
  const queries = [
    "حديقة",
    "مسجد",
    "Park",
    "الملز",
    "مدرسة النخيل",
    "1234",
    "حديـــقة",
    "School",
    "مستشفى",
    "خزان",
    "Bus",
    "النسيم",
    "ملعب",
    "42",
  ];
  const times: number[] = [];
  /** Waits for the /api/assets response whose query has `key` (equal to `value` when given). */
  const settle = async (key: string, value: string | null, act: () => Promise<void>) => {
    const t0 = performance.now();
    const response = page.waitForResponse((r) => {
      const url = new URL(r.url());
      if (url.pathname !== "/api/assets" || !url.searchParams.has(key)) return false;
      return value === null || url.searchParams.get(key) === value;
    });
    await act();
    await response;
    await page.locator("[data-ready=true]").waitFor({ timeout: 30_000 });
    times.push(performance.now() - t0);
  };
  for (const q of queries) {
    await settle("q", q, () => search.fill(q));
  }
  // Back to the full set before the filters (not measured).
  await search.fill("");
  await page.waitForTimeout(800);
  await page.locator("[data-ready=true]").waitFor({ timeout: 30_000 });
  await page.getByRole("button", { name: ar.assets.filters }).click();
  const category = page.getByLabel(ar.assets.category, { exact: true });
  const status = page.getByLabel(ar.assets.status, { exact: true });
  for (const label of ["حديقة", "مسجد", "ملعب"]) {
    await settle("categoryId", null, () => category.selectOption({ label }).then(() => undefined));
  }
  for (const s of ["needs_maintenance", "out_of_service", "good"] as const) {
    await settle("status", null, () =>
      status.selectOption({ label: ar.status[s] }).then(() => undefined),
    );
  }
  await ctx.close();
  return times;
}

// ---------- API measurements ----------
async function apiLoad(cookie: string) {
  const latencies: number[] = [];
  const instance = autocannon({
    url: `${ORIGIN}/api/assets`,
    connections: 5,
    duration: DURATION,
    headers: { cookie, "accept-encoding": "gzip, br" },
  });
  instance.on("response", (_client: unknown, _status: number, _bytes: number, rt: number) =>
    latencies.push(rt),
  );
  const result = await instance;
  return { latencies, result };
}

async function photoOf5MB() {
  // Noise compresses badly: the largest square JPEG (quality 100) between 4 MB and 5 MB is used.
  for (let side = 1900; side > 600; side -= 20) {
    const raw = Buffer.alloc(side * side * 3);
    let x = 2_463_534_242; // xorshift32: noise that JPEG cannot compress much
    for (let i = 0; i < raw.length; i++) {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      raw[i] = x & 0xff;
    }
    const jpg = await sharp(raw, { raw: { width: side, height: side, channels: 3 } })
      .jpeg({ quality: 100 })
      .toBuffer();
    if (jpg.length <= 5_242_880 && jpg.length > 4_000_000) return jpg;
  }
  throw new Error("could not make a ~5 MB JPEG");
}

async function upload(cookie: string, categoryId: string, photo: Buffer) {
  const send = async (ack?: string[]) => {
    const form = new FormData();
    form.set(
      "data",
      JSON.stringify({
        name: `perf ${randomUUID().slice(0, 8)}`,
        categoryId,
        status: "good",
        latitude: Number((24.6 + Math.random() * 0.2).toFixed(6)),
        longitude: Number((46.6 + Math.random() * 0.2).toFixed(6)),
        ...(ack ? { acknowledgedNearbyIds: ack } : {}),
      }),
    );
    form.set("photo", new Blob([new Uint8Array(photo)], { type: "image/jpeg" }), "p.jpg");
    return fetch(`${ORIGIN}/api/assets`, {
      method: "POST",
      headers: { cookie, origin: ORIGIN, "idempotency-key": randomUUID() },
      body: form,
    });
  };
  let res = await send();
  if (res.status === 409)
    res = await send(((await res.json()) as { nearby: { id: string }[] }).nearby.map((n) => n.id));
  if (res.status !== 201) throw new Error(`upload ${res.status} ${await res.text()}`);
}

// ---------- main ----------
async function main() {
  const startedAt = new Date();
  log("database");
  await ensureDatabase();
  log("production build (web with the local tile server)");
  run("npm run build", ROOT, { MAP_TILE_URL: `http://127.0.0.1:${TILE_PORT}/{z}/{x}/{y}.png` });
  log(`seed: E2E accounts + ${ASSETS} synthetic assets`);
  run("node src/db/cli.ts seed-e2e", join(ROOT, "apps/api"), { DATABASE_URL: DB_URL });
  run(`node src/cli/synthetic.ts --assets ${ASSETS} --seed 1`, join(ROOT, "apps/api"), {
    DATABASE_URL: DB_URL,
    PHOTO_DIR: photoDir,
  });

  start("tile server", ["apps/web/e2e/tile-server.ts"], ROOT, { TILE_PORT: String(TILE_PORT) });
  start("api", ["src/server.ts"], join(ROOT, "apps/api"), {
    DATABASE_URL: DB_URL,
    PORT: String(PORT),
    APP_ORIGIN: ORIGIN,
    WEB_DIST: join(ROOT, "apps/web/dist"),
    PHOTO_DIR: photoDir,
    MAP_TILE_URL: `http://127.0.0.1:${TILE_PORT}/{z}/{x}/{y}.png`,
    LOG_LEVEL: "warn",
    NODE_ENV: "production",
  });
  await waitFor(`http://127.0.0.1:${TILE_PORT}/`);
  await waitFor(`${ORIGIN}/api/health`);

  const admin = await login("e2e.admin");
  // Four more Administrators for the concurrent sign-in and upload checks (5 users, DEC-42).
  for (let i = 1; i <= 4; i++) {
    const res = await fetch(`${ORIGIN}/api/users`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: admin, origin: ORIGIN },
      body: JSON.stringify({
        username: `perf.u${i}`,
        fullName: `Perf ${i}`,
        role: "admin",
        password: PASSWORD,
      }),
    });
    if (!res.ok) throw new Error(`perf user ${i}: ${res.status}`);
  }
  const users = ["e2e.admin", "perf.u1", "perf.u2", "perf.u3", "perf.u4"];
  const total = (
    (await (await fetch(`${ORIGIN}/api/assets`, { headers: { cookie: admin } })).json()) as {
      total: number;
    }
  ).total;
  const payload = (
    await (
      await fetch(`${ORIGIN}/api/assets`, { headers: { cookie: admin, "accept-encoding": "gzip" } })
    ).arrayBuffer()
  ).byteLength;
  log(`active assets served: ${total}`);

  const browser = await chromium.launch(CHANNEL === "chromium" ? {} : { channel: CHANNEL });
  const browserVersion = browser.version();
  log("page loads (desktop)");
  const desktop = {
    signin: await pageLoad(browser, "/signin", undefined, false),
    assets: await pageLoad(browser, "/assets", admin, false),
    dashboard: await pageLoad(browser, "/dashboard", admin, false),
  };
  log("page loads (phone, Fast 4G)");
  const phone = {
    signin: await pageLoad(browser, "/signin", undefined, true),
    assets: await pageLoad(browser, "/assets", admin, true),
    dashboard: await pageLoad(browser, "/dashboard", admin, true),
  };
  log("search and filter");
  const search = await searchAndFilter(browser, admin);
  await browser.close();

  log(`GET /api/assets, 5 connections, ${DURATION} s`);
  const api = await apiLoad(admin);

  log("sign-in and 5 MB upload, alone and 5 at once");
  const loginAlone: number[] = [];
  for (let i = 0; i < 5; i++) loginAlone.push(await timed(() => login(users[i]!)));
  const loginTogether: number[] = [];
  for (let round = 0; round < 3; round++) {
    loginTogether.push(...(await Promise.all(users.map((u) => timed(() => login(u))))));
  }
  const photo = await photoOf5MB();
  const cats = (await (
    await fetch(`${ORIGIN}/api/categories`, { headers: { cookie: admin } })
  ).json()) as { id: string; nameEn: string }[];
  const mosque = cats.find((c) => c.nameEn === "Mosque")!.id;
  const cookies = await Promise.all(users.map(login));
  const uploadAlone: number[] = [];
  for (let i = 0; i < 3; i++) uploadAlone.push(await timed(() => upload(admin, mosque, photo)));
  const uploadTogether: number[] = [];
  for (let round = 0; round < 2; round++) {
    uploadTogether.push(
      ...(await Promise.all(cookies.map((c) => timed(() => upload(c, mosque, photo))))),
    );
  }

  // ---------- verdicts and report ----------
  const rows: {
    area: string;
    measure: string;
    value: string;
    target: string;
    pass: boolean | null;
  }[] = [];
  const pageRow = (area: string, name: string, xs: number[]) => {
    rows.push({
      area,
      measure: `${name}: median ${ms(median(xs))}, worst ${ms(Math.max(...xs))} (${xs.length} runs)`,
      value: ms(Math.max(...xs)),
      target: `≤ ${ms(TARGET.pageMs)} (worst)`,
      pass: Math.max(...xs) <= TARGET.pageMs,
    });
  };
  pageRow("Page load, desktop", "Sign-in", desktop.signin);
  pageRow("Page load, desktop", "Assets map + list", desktop.assets);
  pageRow("Page load, desktop", "Dashboard", desktop.dashboard);
  pageRow("Page load, phone Fast 4G", "Sign-in", phone.signin);
  pageRow("Page load, phone Fast 4G", "Assets map + list", phone.assets);
  pageRow("Page load, phone Fast 4G", "Dashboard", phone.dashboard);
  rows.push({
    area: "Search / filter",
    measure: `${search.length} inputs: median ${ms(median(search))}, p95 ${ms(pct(search, 95))}, worst ${ms(Math.max(...search))}`,
    value: ms(Math.max(...search)),
    target: `≤ ${ms(TARGET.searchMs)} (worst)`,
    pass: Math.max(...search) <= TARGET.searchMs,
  });
  const apiP95 = pct(api.latencies, 95);
  const non2xx = api.result.non2xx;
  rows.push({
    area: "API GET /api/assets",
    measure: `${api.latencies.length} requests in ${DURATION} s: p50 ${ms(median(api.latencies))}, p95 ${ms(apiP95)}, p99 ${ms(pct(api.latencies, 99))}, max ${ms(Math.max(...api.latencies))}; errors ${api.result.errors}, non-2xx ${non2xx}`,
    value: ms(apiP95),
    target: `p95 ≤ ${ms(TARGET.apiP95Ms)}`,
    pass: apiP95 <= TARGET.apiP95Ms && non2xx === 0 && api.result.errors === 0,
  });
  const queue = (alone: number[], together: number[]) => Math.max(...together) / median(alone);
  const loginRatio = queue(loginAlone, loginTogether);
  const uploadRatio = queue(uploadAlone, uploadTogether);
  rows.push({
    area: "Sign-in (informational)",
    measure: `alone median ${ms(median(loginAlone))}; 5 at once median ${ms(median(loginTogether))}, worst ${ms(Math.max(...loginTogether))} (worst ÷ alone = ${loginRatio.toFixed(1)})`,
    value: ms(Math.max(...loginTogether)),
    target: "informational",
    pass: null,
  });
  rows.push({
    area: `Save asset with ${(photo.length / 1_048_576).toFixed(1)} MB photo (informational)`,
    measure: `alone median ${ms(median(uploadAlone))}; 5 at once median ${ms(median(uploadTogether))}, worst ${ms(Math.max(...uploadTogether))} (worst ÷ alone = ${uploadRatio.toFixed(1)})`,
    value: ms(Math.max(...uploadTogether)),
    target: "informational",
    pass: null,
  });

  const failed = rows.filter((r) => r.pass === false);
  const cpu = os.cpus();
  const docker = (() => {
    try {
      return execSync("docker version --format {{.Server.Version}}", { encoding: "utf8" }).trim();
    } catch {
      return "not found";
    }
  })();
  const date = startedAt.toLocaleDateString("en-CA"); // YYYY-MM-DD on this computer's calendar
  const report = `# Performance test — ${date}

Task T-26 · NFR-01, NFR-02 · PS §11 · script \`scripts/perf/run.ts\` (\`npm run perf\`). Generated by the script; numbers are not edited by hand.

**Result: ${failed.length ? `${failed.length} target(s) missed — see "Findings"` : "every target met"}.**

## Conditions
| Item | Value |
|---|---|
| Machine | ${cpu[0]?.model.trim()} · ${cpu.length} logical CPUs · ${(os.totalmem() / 1_073_741_824).toFixed(1)} GB RAM |
| OS | ${os.type()} ${os.release()} (${os.arch()}) |
| Node.js | ${process.version} · \`UV_THREADPOOL_SIZE\` ${process.env.UV_THREADPOOL_SIZE ?? "unset (libuv default 4)"} |
| Database | PostGIS 17-3.5 in Docker ${docker}, same machine |
| Browser | ${CHANNEL === "msedge" ? "Microsoft Edge" : CHANNEL} ${browserVersion} (Chromium engine; PS §11 names Chrome — same engine, no browser download, DEC-58 lists browsers actually run) |
| Build | production (\`npm run build\`), API serving the built web app on ${ORIGIN} |
| Data | ${ASSETS.toLocaleString("en-US")} synthetic assets (seed 1, T-24), ${total.toLocaleString("en-US")} active; 8 categories; 55 accounts. \`GET /api/assets\` full set: ${(payload / 1024).toFixed(0)} KB gzip |
| Tiles | local blank tile server (ADR-007) |
| Network | desktop: unthrottled localhost; phone 390×844: Chrome "Fast 4G" (9 Mb/s down, 1.5 Mb/s up, 165 ms) |
| Runs | page loads ${RUNS} per page, fresh browser context each (empty cache); search/filter ${search.length}; autocannon ${DURATION} s, 5 connections |
| Started | ${startedAt.toISOString()} |

## Results
| Area | Measure | Target | Result |
|---|---|---|---|
${rows.map((r) => `| ${r.area} | ${r.measure} | ${r.target} | ${r.pass === null ? "—" : r.pass ? "pass" : "**miss**"} |`).join("\n")}

Page load = navigation start → the page's \`data-ready\` attribute (sign-in form shown; assets: the result set in the list and every marker on the map; dashboard: numbers shown). Search/filter = input → the \`/api/assets\` response → \`data-ready\` again (the 300 ms debounce is included).

## Thread-pool check (F-1, DEC-94)
Argon2 (sign-in) and sharp (photo) run on the libuv thread pool (4 threads by default). With 5 users at once, the worst request took ${loginRatio.toFixed(1)}× a lone sign-in and ${uploadRatio.toFixed(1)}× a lone upload.
${loginRatio > 2 || uploadRatio > 2 ? "**Queuing observed (worst > 2× alone).** `UV_THREADPOOL_SIZE` is not changed by this task; the finding is raised with options (see Findings)." : "No queuing worth acting on (worst ≤ 2× alone), so `UV_THREADPOOL_SIZE` stays at the default (F-1)."}

## Findings
${failed.length ? failed.map((r) => `- **${r.area}** missed (${r.value}; target ${r.target}). Options from TASKS T-26: canvas markers instead of DOM markers; an index on \`name_search\` (trigram); trimming the list payload. Not fixed in this task — raised for a decision.`).join("\n") : "- None: every target met."}${loginRatio > 2 || uploadRatio > 2 ? "\n- Thread-pool queuing at 5 concurrent users: options — raise `UV_THREADPOOL_SIZE` (e.g. 8) in the image; or accept (informational measures, no target)." : ""}

## Where the next limit is expected (DEC-84)
The full active set is sent to the browser in one response and clustered there. Well beyond 10,000 active assets, the response size and the marker build time grow linearly; the next step would be server-side paging or tiling of the map data (ADR-007), not needed for this load.
`;
  mkdirSync(join(ROOT, "docs/05-quality"), { recursive: true });
  const file = join(ROOT, `docs/05-quality/perf-${date}.md`);
  writeFileSync(file, report);
  log(`report: ${file}`);
  for (const r of rows)
    log(`${r.pass === null ? "info" : r.pass ? "pass" : "MISS"} · ${r.area} · ${r.measure}`);
  return failed.length ? 1 : 0;
}

try {
  process.exitCode = await main();
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  for (const c of children) c.kill();
  rmSync(photoDir, { recursive: true, force: true });
}
