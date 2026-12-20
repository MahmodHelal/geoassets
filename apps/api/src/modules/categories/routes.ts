import { categoryCreateSchema, categoryUpdateSchema } from "@geoassets/shared";
import type { FastifyBaseLogger } from "fastify";
import { z } from "zod";
import type { AppModule } from "../../app.ts";
import { categoriesService } from "./service.ts";

const category = z.object({
  id: z.string(),
  nameAr: z.string(),
  nameEn: z.string(),
  activeAssetCount: z.number().int(),
  inUse: z.boolean(),
  version: z.number().int(),
});
const params = z.object({ id: z.uuid() });
const actor = (request: { userId?: string; log: FastifyBaseLogger }) => ({
  id: request.userId!,
  log: request.log,
});

/** F-03: categories; listing for every signed-in user, changes for Administrators (PS §5.2). */
export const categoriesModule: AppModule = (api, ctx) => {
  const service = categoriesService(ctx);

  api.get(
    "/api/categories",
    {
      config: { role: "any" },
      schema: {
        operationId: "listCategories",
        summary: "List categories",
        response: { 200: z.array(category) },
      },
    },
    async () => service.list(),
  );

  api.post(
    "/api/categories",
    {
      config: { role: "admin" },
      schema: {
        operationId: "createCategory",
        summary: "Add a category",
        body: categoryCreateSchema,
        response: { 201: z.object({ category }) },
      },
    },
    async (request, reply) =>
      reply.code(201).send({ category: await service.create(actor(request), request.body) }),
  );

  api.patch(
    "/api/categories/:id",
    {
      config: { role: "admin" },
      schema: {
        operationId: "updateCategory",
        summary: "Rename a category",
        params,
        body: categoryUpdateSchema,
        response: { 200: z.object({ category }) },
      },
    },
    async (request) => ({
      category: await service.update(actor(request), request.params.id, request.body),
    }),
  );

  api.delete(
    "/api/categories/:id",
    {
      config: { role: "admin" },
      schema: {
        operationId: "deleteCategory",
        summary: "Delete an unused category",
        params,
        response: { 204: z.null() },
      },
    },
    async (request, reply) => {
      await service.remove(actor(request), request.params.id);
      return reply.code(204).send(null);
    },
  );
};
