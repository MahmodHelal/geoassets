import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { sendProblem } from "./problem.ts";
import type { RouteRole } from "./routes.ts";

/**
 * The seam for T-05: the auth module supplies `authorize`, which loads the
 * session and user and returns false (after replying) when access is refused.
 * Without it every non-public route is refused (default deny).
 */
export type Authorize = (
  request: FastifyRequest,
  reply: FastifyReply,
  role: Exclude<RouteRole, "public">,
) => Promise<boolean>;

export function registerAccessCheck(app: FastifyInstance, authorize?: Authorize) {
  app.addHook("onRequest", async (request, reply) => {
    const role = request.routeOptions.config?.role;
    if (!role || role === "public") return;
    if (!authorize) return sendProblem(reply, 401, "unauthenticated");
    if (!(await authorize(request, reply, role))) return reply;
  });
}

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** ADR-008: unsafe API requests must come from the app's own origin (CSRF defence besides SameSite=Strict). */
export function registerOriginCheck(app: FastifyInstance, appOrigin: string) {
  app.addHook("onRequest", async (request, reply) => {
    if (!unsafeMethods.has(request.method) || !request.url.startsWith("/api")) return;
    if (request.headers.origin !== appOrigin) {
      request.log.warn(
        { event: "access.denied", reason: "origin", origin: request.headers.origin ?? null },
        "origin refused",
      );
      return sendProblem(reply, 403, "forbidden");
    }
  });
}
