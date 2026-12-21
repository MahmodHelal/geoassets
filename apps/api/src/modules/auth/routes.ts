import { loginSchema } from "@geoassets/shared";
import { z } from "zod";
import type { AppModule } from "../../app.ts";
import { sendProblem } from "../../platform/problem.ts";
import { authService, SESSION_COOKIE } from "./service.ts";

const me = z.object({
  id: z.string(),
  username: z.string(),
  fullName: z.string(),
  role: z.enum(["admin", "viewer"]),
});

/** F-01: sign-in, sign-out, current user (PS §5.2). */
export const authModule: AppModule = (api, ctx) => {
  const service = authService(ctx);
  // ADR-008 / review #5: Secure everywhere except plain http on the host named exactly localhost.
  const origin = new URL(ctx.config.appOrigin);
  const secure = !(origin.protocol === "http:" && origin.hostname === "localhost");

  api.post(
    "/api/auth/login",
    {
      config: { role: "public" },
      schema: {
        operationId: "login",
        summary: "Sign in",
        security: [],
        body: loginSchema,
        response: { 200: z.object({ user: me }) },
      },
    },
    async (request, reply) => {
      const { username, password } = request.body;
      const result = await service.login(username, password, request.ip ?? null, request.log);
      if (result.kind === "blocked") return sendProblem(reply, 429, "too_many_attempts");
      if (result.kind === "invalid") return sendProblem(reply, 401, "invalid_credentials");
      if (result.kind === "inactive") return sendProblem(reply, 403, "account_inactive");
      reply.setCookie(SESSION_COOKIE, result.token, {
        httpOnly: true,
        sameSite: "strict",
        secure,
        path: "/",
        expires: result.expiresAt,
      });
      return { user: result.user };
    },
  );

  api.post(
    "/api/auth/logout",
    {
      config: { role: "any" },
      schema: { operationId: "logout", summary: "Sign out", response: { 204: z.null() } },
    },
    async (request, reply) => {
      await service.logout(request);
      reply.clearCookie(SESSION_COOKIE, { path: "/" });
      return reply.code(204).send(null);
    },
  );

  api.get(
    "/api/auth/me",
    {
      config: { role: "any" },
      schema: { operationId: "getMe", summary: "Current user", response: { 200: me } },
    },
    async (request) => request.user!,
  );
};
