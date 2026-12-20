import { passwordResetSchema, userCreateSchema, userUpdateSchema } from "@geoassets/shared";
import { z } from "zod";
import type { AppModule } from "../../app.ts";
import { usersService } from "./service.ts";

const user = z.object({
  id: z.string(),
  username: z.string(),
  fullName: z.string(),
  role: z.enum(["admin", "viewer"]),
  isActive: z.boolean(),
  version: z.number().int(),
});
const params = z.object({ id: z.uuid() });

/** F-02: user accounts, Administrators only (PS §5.2). There is no delete route (AC-02.6). */
export const usersModule: AppModule = (api, ctx) => {
  const service = usersService(ctx);
  const actor = (request: { userId?: string; log: import("fastify").FastifyBaseLogger }) => ({
    id: request.userId!,
    log: request.log,
  });

  api.get(
    "/api/users",
    {
      config: { role: "admin" },
      schema: { operationId: "listUsers", summary: "List users", response: { 200: z.array(user) } },
    },
    async () => service.list(),
  );

  api.post(
    "/api/users",
    {
      config: { role: "admin" },
      schema: {
        operationId: "createUser",
        summary: "Create a user",
        body: userCreateSchema,
        response: { 201: z.object({ user }) },
      },
    },
    async (request, reply) =>
      reply.code(201).send({ user: await service.create(actor(request), request.body) }),
  );

  api.patch(
    "/api/users/:id",
    {
      config: { role: "admin" },
      schema: {
        operationId: "updateUser",
        summary: "Edit, activate or deactivate a user",
        params,
        body: userUpdateSchema,
        response: { 200: z.object({ user }) },
      },
    },
    async (request) => ({
      user: await service.update(actor(request), request.params.id, request.body),
    }),
  );

  api.post(
    "/api/users/:id/password",
    {
      config: { role: "admin" },
      schema: {
        operationId: "resetUserPassword",
        summary: "Set a new password for another user",
        params,
        body: passwordResetSchema,
        response: { 204: z.null() },
      },
    },
    async (request, reply) => {
      await service.resetPassword(actor(request), request.params.id, request.body.password);
      return reply.code(204).send(null);
    },
  );
};
