import type { FastifyInstance } from "fastify";

/**
 * PS §6.1: every route declares who may call it.
 * - "public": no session (only sign-in and health).
 * - "any": any signed-in user.  - "admin": Administrators only.
 */
export type RouteRole = "public" | "any" | "admin";

declare module "fastify" {
  interface FastifyContextConfig {
    role?: RouteRole;
  }
}

const roles = new Set<RouteRole>(["public", "any", "admin"]);

/** Start-up fails for an /api route without a valid config.role (default deny). */
export function requireRouteRoles(app: FastifyInstance) {
  app.addHook("onRoute", (route) => {
    if (!route.url.startsWith("/api")) return;
    const role = (route.config as { role?: RouteRole } | undefined)?.role;
    if (!role || !roles.has(role)) {
      throw new Error(
        `Route ${String(route.method)} ${route.url} must declare config.role (public | any | admin)`,
      );
    }
  });
}
