import type { FastifyBaseLogger } from "fastify";
import pino, { type DestinationStream } from "pino";
import type { Config } from "./config.ts";

/** PS §10: never log passwords, cookies, authorization headers or session tokens. */
export const redactPaths = [
  "password",
  "*.password",
  "*.*.password",
  "cookie",
  "*.cookie",
  "authorization",
  "*.authorization",
  "req.headers.cookie",
  "req.headers.authorization",
  'res.headers["set-cookie"]',
  "token",
  "*.token",
];

export function createLogger(
  level: Config["logLevel"],
  stream?: DestinationStream,
): FastifyBaseLogger {
  return pino({ level, redact: { paths: redactPaths, censor: "[REDACTED]" } }, stream);
}
