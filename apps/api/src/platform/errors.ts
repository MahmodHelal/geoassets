import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { hasZodFastifySchemaValidationErrors } from "fastify-type-provider-zod";
import { errorCodes, type ErrorCode } from "@geoassets/shared";
import { Problem, sendProblem, type FieldError } from "./problem.ts";

const knownCodes = new Set<string>(errorCodes);

/** PS §5.1 and §9: one error model for every route. */
export function registerErrorHandling(
  app: FastifyInstance,
  onNotFound?: (request: FastifyRequest, reply: FastifyReply) => unknown,
) {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof Problem) return sendProblem(reply, error.status, error.code, error.extra);
    if (hasZodFastifySchemaValidationErrors(error)) {
      const errors: FieldError[] = error.validation.map((v) => ({
        field: v.instancePath.replace(/^\//, "").replaceAll("/", "."),
        code: knownCodes.has(v.message ?? "") ? (v.message as string) : v.keyword,
        params: v.params,
      }));
      const business = errors.find((e) => e.code !== "validation" && knownCodes.has(e.code));
      return sendProblem(reply, 422, (business?.code as ErrorCode) ?? "validation", { errors });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    if (status === 413) return sendProblem(reply, 413, "photo_too_large");
    if (status === 429) return sendProblem(reply, 429, "too_many_attempts");
    if (status === 404) return sendProblem(reply, 404, "not_found");
    if (status === 400) return sendProblem(reply, 422, "validation");
    if (status > 400 && status < 500) return sendProblem(reply, status, "validation");
    request.log.error({ err: error }, "unhandled error");
    return sendProblem(reply, 500, "internal");
  });

  app.setNotFoundHandler(async (request, reply) =>
    onNotFound ? onNotFound(request, reply) : sendProblem(reply, 404, "not_found"),
  );
}
