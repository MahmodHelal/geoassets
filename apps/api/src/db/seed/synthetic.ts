import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeArabic, type AssetStatus } from "@geoassets/shared";
import { sql, type Kysely } from "kysely";
import sharp from "sharp";
import { hashPassword } from "../../modules/auth/passwords.ts";
import type { DB } from "../types.ts";

/**
 * T-24 — DEC-49, NFR-12, PS §11: deterministic synthetic data for demos and the performance test.
 * The same seed and `now` give the same rows. Only into a database with no categories or assets.
 * Accounts get a random password nobody knows (DEC-79: passwords are never set by a script).
 */
export type SyntheticOptions = { assets: number; seed: number; photoDir: string; now?: Date };
export type SyntheticSummary = {
  assets: number;
  deleted: number;
  photos: number;
  clustered: number;
  categories: number;
  users: number;
  byStatus: Record<AssetStatus, number>;
  ms: number;
};

const CATEGORIES = [
  ["حديقة", "Park"],
  ["مدرسة", "School"],
  ["مسجد", "Mosque"],
  ["مستشفى", "Hospital"],
  ["إنارة شارع", "Street light"],
  ["خزان مياه", "Water tank"],
  ["محطة حافلات", "Bus stop"],
  ["ملعب", "Playground"],
] as const;
const STATUSES: AssetStatus[] = ["good", "needs_maintenance", "out_of_service"];
const PLACES = [
  "الملز",
  "السلام",
  "النخيل",
  "الروضة",
  "العليا",
  "الشاطئ",
  "الورود",
  "الحمراء",
  "الفيصلية",
  "النسيم",
];
const PLACES_EN = [
  "Al Malaz",
  "Al Salam",
  "Al Nakheel",
  "Al Rawdah",
  "Al Olaya",
  "Corniche",
  "Al Wurud",
  "King Fahd",
  "Al Faisaliyah",
  "Al Naseem",
];
const WITH_DIACRITICS = ["حَدِيقَة", "مَدْرَسَة", "مَسْجِد", "مُسْتَشْفَى", "إِنَارَة", "خَزَّان", "مَحَطَّة", "مَلْعَب"];
const WITH_TATWEEL = [
  "حديـــقة",
  "مدرســة",
  "مسـجد",
  "مستشـفى",
  "إنـارة",
  "خـزان",
  "محطـة",
  "ملعـب",
];
const NOTE_WORDS = [
  "يحتاج",
  "فحص",
  "دوري",
  "تم",
  "إصلاح",
  "الإنارة",
  "السياج",
  "maintenance",
  "checked",
  "صيانة",
  "الأرضية",
  "المدخل",
];
// The Kingdom's bounding box; candidates outside the boundary are dropped by PostGIS (ADR-006).
const BOX = { south: 16.3, north: 32.2, west: 34.5, east: 55.7 };
const DAY = 86_400_000;

/** mulberry32: small, fast and deterministic. */
function prng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  return {
    next,
    int: (n: number) => Math.floor(next() * n),
    pick: <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!,
    chance: (p: number) => next() < p,
    uuid: () => {
      const h = Array.from({ length: 32 }, () => Math.floor(next() * 16).toString(16));
      h[12] = "4";
      h[16] = ((Number.parseInt(h[16]!, 16) & 3) | 8).toString(16);
      const s = h.join("");
      return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
    },
  };
}
type Rng = ReturnType<typeof prng>;

function assetName(rng: Rng, cat: number, i: number): string {
  const [ar, en] = CATEGORIES[cat]!;
  switch (rng.int(6)) {
    case 0:
      return `${WITH_DIACRITICS[cat]} ${rng.pick(PLACES)}`;
    case 1:
      return `${WITH_TATWEEL[cat]} ${rng.pick(PLACES)}`;
    case 2:
      return `${en} ${rng.pick(PLACES_EN)} ${i}`;
    case 3:
      return `${ar} ${rng.pick(PLACES_EN)}`; // mixed Arabic and English
    default:
      return `${ar} ${rng.pick(PLACES)} ${i}`;
  }
}

function notes(rng: Rng): string | null {
  const r = rng.next();
  if (r < 0.4) return null;
  const target = r > 0.97 ? 1000 : 20 + rng.int(300);
  let text = "";
  while (text.length < target) text += `${rng.pick(NOTE_WORDS)} `;
  return text.slice(0, target).trimEnd().padEnd(target, "."); // a word boundary may leave a space
}

function registeredAt(rng: Rng, now: Date): Date {
  const day = Math.floor(now.getTime() / DAY) * DAY;
  const daysBack = 1 + rng.int(364);
  if (rng.chance(0.03)) {
    // within a minute of Riyadh midnight (21:00 UTC), on either side (BRL-09, BRL-24)
    return new Date(day - daysBack * DAY + 21 * 3_600_000 + (rng.int(120) - 60) * 1000);
  }
  return new Date(day - daysBack * DAY + rng.int(DAY));
}

/**
 * Points inside the boundary, in a deterministic order: candidates from the generator, kept if a
 * subdivided part of the boundary covers them at least ~1 km from that part's edge. The margin keeps
 * the 5–15 m neighbours inside too, and makes the planar test agree with the geography one
 * (ST_Covers on the full geography costs ~25 ms a point; the indexed parts cost microseconds).
 */
async function insidePoints(db: Kysely<DB>, rng: Rng, n: number) {
  const out: { lat: number; lon: number }[] = [];
  while (out.length < n) {
    const lats: number[] = [];
    const lons: number[] = [];
    for (let i = 0; i < 4000; i++) {
      lats.push(Number((BOX.south + rng.next() * (BOX.north - BOX.south)).toFixed(6)));
      lons.push(Number((BOX.west + rng.next() * (BOX.east - BOX.west)).toFixed(6)));
    }
    const { rows } = await sql<{ i: string }>`
      SELECT p.i FROM unnest(${lats}::float8[], ${lons}::float8[]) WITH ORDINALITY AS p(lat, lon, i)
      WHERE EXISTS (SELECT 1 FROM syn_boundary_parts b
                    WHERE ST_Covers(b.g, ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326))
                      AND NOT ST_DWithin(ST_Boundary(b.g), ST_SetSRID(ST_MakePoint(p.lon, p.lat), 4326), 0.01))
      ORDER BY p.i`.execute(db);
    for (const { i } of rows) out.push({ lat: lats[Number(i) - 1]!, lon: lons[Number(i) - 1]! });
  }
  return out.slice(0, n);
}

/** A point 5–15 m from `p` (spherical offset; the database measures the real distance). */
function nearby(rng: Rng, p: { lat: number; lon: number }) {
  const d = 5.5 + rng.next() * 9; // keeps rounding to 6 decimals inside 5–15 m
  const bearing = rng.next() * 2 * Math.PI;
  const dLat = (d * Math.cos(bearing)) / 111_320;
  const dLon = (d * Math.sin(bearing)) / (111_320 * Math.cos((p.lat * Math.PI) / 180));
  return { lat: Number((p.lat + dLat).toFixed(6)), lon: Number((p.lon + dLon).toFixed(6)) };
}

async function photo(rng: Rng, dir: string, key: string, png: boolean) {
  const img = sharp({
    create: {
      width: 64,
      height: 48,
      channels: 3,
      background: { r: rng.int(256), g: rng.int(256), b: rng.int(256) },
    },
  });
  await writeFile(
    join(dir, key),
    png ? await img.png().toBuffer() : await img.jpeg({ quality: 85 }).toBuffer(),
  );
}

export async function seedSynthetic(
  db: Kysely<DB>,
  options: SyntheticOptions,
): Promise<SyntheticSummary> {
  const started = Date.now();
  const { assets: n, seed, photoDir } = options;
  const now = options.now ?? new Date();
  if (!Number.isInteger(n) || n < 1) throw new Error("--assets must be a positive whole number");
  const { rows: used } = await sql<{ n: number }>`
    SELECT (SELECT count(*) FROM categories) + (SELECT count(*) FROM assets) AS n`.execute(db);
  if (Number(used[0]!.n) > 0)
    throw new Error(
      "The database is not empty (categories or assets exist); use a fresh database.",
    );
  const rng = prng(seed);
  await mkdir(photoDir, { recursive: true });
  await sql`DROP TABLE IF EXISTS syn_boundary_parts`.execute(db);
  await sql`CREATE TEMP TABLE syn_boundary_parts AS
            SELECT ST_Subdivide(geog::geometry, 255) AS g FROM boundary WHERE name = 'kingdom'`.execute(
    db,
  );
  await sql`CREATE INDEX ON syn_boundary_parts USING gist (g)`.execute(db);

  const passwordHash = await hashPassword(randomBytes(24).toString("base64url"));
  const users = Array.from({ length: 50 }, (_, i) => ({
    username: `syn.user${String(i + 1).padStart(2, "0")}`,
    full_name: i % 2 ? `Synthetic User ${i + 1}` : `مستخدم تجريبي ${i + 1}`,
    role: i < 3 ? ("admin" as const) : ("viewer" as const),
    is_active: i < 3 || !rng.chance(0.1),
    password_hash: passwordHash,
  }));
  const taken = await db
    .selectFrom("users")
    .select("username")
    .where(
      sql<string>`lower(username)`,
      "in",
      users.map((u) => u.username),
    )
    .execute();
  if (taken.length)
    throw new Error(
      `Accounts of the synthetic data already exist (${taken.map((u) => u.username).join(", ")}); use a fresh database.`,
    );
  const categoryIds = await db.transaction().execute(async (trx) => {
    await trx.insertInto("users").values(users).execute();
    const rows = await trx
      .insertInto("categories")
      .values(CATEGORIES.map(([name_ar, name_en]) => ({ name_ar, name_en })))
      .returning(["id", "name_en"])
      .execute();
    return CATEGORIES.map(([, en]) => rows.find((r) => r.name_en === en)!.id);
  });

  // About 1 in 12 assets gets 1–3 same-category neighbours at 5–15 m (AC-05 cases on real-looking data).
  const bases = await insidePoints(db, rng, n);
  const points: { lat: number; lon: number; cat?: number }[] = [];
  let clustered = 0;
  for (let i = 0; points.length < n; i++) {
    const p = bases[i]!;
    const cat = rng.int(CATEGORIES.length);
    points.push({ ...p, cat });
    if (rng.chance(1 / 12)) {
      const extra = 1 + rng.int(3);
      for (let k = 0; k < extra && points.length < n; k++) {
        points.push({ ...nearby(rng, p), cat });
        clustered++;
      }
    }
  }
  const final = points;

  const byStatus: Record<AssetStatus, number> = {
    good: 0,
    needs_maintenance: 0,
    out_of_service: 0,
  };
  let deleted = 0;
  let photos = 0;
  const rows = [];
  for (let i = 0; i < n; i++) {
    const p = final[i]!;
    const cat = p.cat!;
    const name = assetName(rng, cat, i + 1);
    const r = rng.next();
    const status = STATUSES[r < 0.7 ? 0 : r < 0.9 ? 1 : 2]!;
    const registered = registeredAt(rng, now);
    const isDeleted = rng.chance(0.03);
    let photo_key: string | null = null;
    let photo_type: "image/jpeg" | "image/png" | null = null;
    if (rng.chance(0.02)) {
      const png = rng.chance(0.3);
      photo_key = `${rng.uuid()}.${png ? "png" : "jpg"}`;
      photo_type = png ? "image/png" : "image/jpeg";
      await photo(rng, photoDir, photo_key, png);
      photos++;
    }
    if (isDeleted) deleted++;
    else byStatus[status]++;
    rows.push({
      name,
      name_search: normalizeArabic(name),
      category_id: categoryIds[cat]!,
      status,
      location: sql<string>`ST_SetSRID(ST_MakePoint(${p.lon}, ${p.lat}), 4326)::geography`,
      notes: notes(rng),
      photo_key,
      photo_type,
      registered_at: registered,
      updated_at: registered,
      deleted_at: isDeleted
        ? new Date(Math.min(registered.getTime() + 7 * DAY, now.getTime()))
        : null,
      create_request_id: rng.uuid(),
    });
  }
  for (let i = 0; i < rows.length; i += 1000) {
    await db
      .insertInto("assets")
      .values(rows.slice(i, i + 1000))
      .execute();
  }
  await sql`DROP TABLE syn_boundary_parts`.execute(db);
  return {
    assets: n,
    deleted,
    photos,
    clustered,
    categories: CATEGORIES.length,
    users: users.length,
    byStatus,
    ms: Date.now() - started,
  };
}
