import type { FastifyReply } from "fastify";
import type { ErrorCode } from "@geoassets/shared";

/** Codes the platform itself uses besides the API error codes of PS §5.2. */
export type PlatformCode = "not_found" | "service_unavailable" | "internal";

export type FieldError = { field: string; code: string; params?: Record<string, unknown> };

const titles: Record<number, string> = {
  401: "Unauthenticated",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  413: "Payload Too Large",
  415: "Unsupported Media Type",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

/** PS §5.1: RFC 9457 problem details with a stable machine `code`. */
export function sendProblem(
  reply: FastifyReply,
  status: number,
  code: ErrorCode | PlatformCode,
  extra: { errors?: FieldError[]; [key: string]: unknown } = {},
) {
  return reply
    .code(status)
    .type("application/problem+json")
    .send({ type: "about:blank", title: titles[status] ?? "Error", status, code, ...extra });
}
