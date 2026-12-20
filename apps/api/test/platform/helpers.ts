import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Writable } from "node:stream";
import { loadConfig, type Config } from "../../src/platform/config.ts";

export function testConfig(env: Record<string, string> = {}): Config {
  return loadConfig({
    DATABASE_URL: "postgresql://postgres:x@127.0.0.1:1/unreachable_test",
    APP_ORIGIN: "http://localhost:8080",
    MAP_TILE_URL: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    LOG_LEVEL: "silent",
    ...env,
  });
}

export function webDist(): string {
  const dir = mkdtempSync(join(tmpdir(), "ga-web-"));
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>GeoAssets</title>");
  return dir;
}

export function captureStream() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _enc, done) {
      lines.push(String(chunk));
      done();
    },
  });
  return { stream, text: () => lines.join("") };
}
