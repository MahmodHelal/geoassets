import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildApp } from "../app.ts";
import { loadConfig } from "../platform/config.ts";

/** Writes the OpenAPI document without starting a server or touching a database. */
const out = resolve(process.argv[2] ?? "dist/openapi.json");
const app = await buildApp(
  loadConfig({ DATABASE_URL: "postgresql://unused@127.0.0.1:1/openapi_only", LOG_LEVEL: "silent" }),
);
await app.ready();
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(app.swagger(), null, 2));
await app.close();
process.stdout.write(`OpenAPI written to ${out}\n`);
