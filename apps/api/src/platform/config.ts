import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  APP_ORIGIN: z.url().default("http://localhost:8080"),
  PHOTO_DIR: z.string().min(1).default("./photos"),
  SESSION_IDLE_MIN: z.coerce.number().int().positive().default(60),
  SESSION_MAX_HOURS: z.coerce.number().int().positive().default(12),
  MAP_TILE_URL: z.string().min(1).default("https://tile.openstreetmap.org/{z}/{x}/{y}.png"),
  MAP_TILE_ATTRIBUTION: z.string().default(""),
  MAP_TILE_KEY: z.string().optional(),
  WEB_DIST: z.string().optional(),
  // B-39: addresses whose X-Forwarded-For is believed (the HTTPS proxy), e.g. "uniquelocal".
  TRUST_PROXY: z.string().optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

export type Config = {
  databaseUrl: string;
  port: number;
  appOrigin: string;
  photoDir: string;
  sessionIdleMin: number;
  sessionMaxHours: number;
  mapTileUrl: string;
  mapTileAttribution: string;
  mapTileKey?: string;
  webDist?: string;
  trustProxy?: string;
  logLevel: z.infer<typeof envSchema>["LOG_LEVEL"];
};

/** PS §13: configuration comes from the environment and is validated at start-up. */
export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => `${i.path.join(".") || "env"}: ${i.message}`);
    throw new Error(`Invalid configuration — ${fields.join("; ")}`);
  }
  const e = parsed.data;
  return {
    databaseUrl: e.DATABASE_URL,
    port: e.PORT,
    appOrigin: e.APP_ORIGIN,
    photoDir: e.PHOTO_DIR,
    sessionIdleMin: e.SESSION_IDLE_MIN,
    sessionMaxHours: e.SESSION_MAX_HOURS,
    mapTileUrl: e.MAP_TILE_URL,
    mapTileAttribution: e.MAP_TILE_ATTRIBUTION,
    mapTileKey: e.MAP_TILE_KEY || undefined,
    webDist: e.WEB_DIST,
    trustProxy: e.TRUST_PROXY || undefined,
    logLevel: e.LOG_LEVEL,
  };
}

/** ADR-007: the CSP source for map tiles, taken from the tile URL template. */
export function tileSource(tileUrl: string): string {
  const match = /^(https?:\/\/[^/]+)/.exec(tileUrl);
  if (!match?.[1]) throw new Error("MAP_TILE_URL must start with http:// or https://");
  return match[1].replace("{s}", "*");
}
