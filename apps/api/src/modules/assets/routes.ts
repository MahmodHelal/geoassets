import type { FastifyRequest } from "fastify";
import { assetQuerySchema } from "@geoassets/shared";
import { z } from "zod";
import type { AppModule } from "../../app.ts";
import { Problem } from "../../platform/problem.ts";
import { assetsService } from "./service.ts";

export const assetDetail = z.object({
  id: z.string(),
  number: z.number().int(),
  name: z.string(),
  categoryId: z.string(),
  status: z.enum(["good", "needs_maintenance", "out_of_service"]),
  latitude: z.number(),
  longitude: z.number(),
  notes: z.string().nullable(),
  hasPhoto: z.boolean(),
  registeredAt: z.string(),
  version: z.number().int(),
});
const uuid = z.uuid();

/** PS §5.2: multipart with a `data` part (JSON text) and an optional `photo` file part. */
async function readAssetParts(request: FastifyRequest) {
  if (!request.isMultipart()) {
    throw new Problem(422, "validation", {
      errors: [{ field: "body", code: "multipart_required" }],
    });
  }
  let text: string | undefined;
  let photo: Buffer | undefined;
  for await (const part of request.parts()) {
    if (part.type === "file") {
      const buf = await part.toBuffer(); // over 5,242,880 bytes → 413 photo_too_large
      if (part.fieldname === "photo") photo = buf;
    } else if (part.fieldname === "data") {
      text = String(part.value);
    }
  }
  let data: unknown;
  try {
    data = text === undefined ? {} : JSON.parse(text);
  } catch {
    throw new Problem(422, "validation", { errors: [{ field: "data", code: "invalid_json" }] });
  }
  return { data, photo };
}

/** BRL-20: the client sends a UUID per form; a missing or malformed key is refused before any work. */
function idempotencyKey(request: FastifyRequest) {
  const key = request.headers["idempotency-key"];
  if (typeof key !== "string" || !uuid.safeParse(key).success) {
    throw new Problem(400, "validation", {
      errors: [{ field: "Idempotency-Key", code: "invalid_uuid" }],
    });
  }
  return key;
}

const assetSummary = assetDetail.pick({
  id: true,
  number: true,
  name: true,
  categoryId: true,
  status: true,
  latitude: true,
  longitude: true,
  registeredAt: true,
});
const params = z.object({ id: z.uuid() });

/** F-04 (T-11), F-08–F-11 (T-12), F-06–F-07 (T-13). */
export const assetsModule: AppModule = (api, ctx) => {
  const service = assetsService(ctx);

  api.get(
    "/api/assets",
    {
      config: { role: "any" },
      schema: {
        operationId: "listAssets",
        summary: "Active assets matching the search and filters (map and list)",
        querystring: assetQuerySchema,
        response: { 200: z.object({ total: z.number().int(), items: z.array(assetSummary) }) },
      },
    },
    async (request) => service.list(request.query),
  );

  api.get(
    "/api/assets/:id",
    {
      config: { role: "any" },
      schema: {
        operationId: "getAsset",
        summary: "Asset details",
        params,
        response: { 200: assetDetail },
      },
    },
    async (request) => service.get(request.params.id),
  );

  api.get(
    "/api/assets/:id/photo",
    {
      config: { role: "any" },
      schema: { operationId: "getAssetPhoto", summary: "Asset photo (JPEG or PNG)", params },
    },
    async (request, reply) => {
      const { data, type } = await service.photo(request.params.id);
      return reply.type(type).header("cache-control", "private, no-store").send(data);
    },
  );

  api.post(
    "/api/assets",
    {
      config: { role: "admin" },
      schema: {
        operationId: "createAsset",
        summary:
          "Register an asset (multipart: data JSON + optional photo; Idempotency-Key header)",
        consumes: ["multipart/form-data"],
        response: { 200: z.object({ asset: assetDetail }), 201: z.object({ asset: assetDetail }) },
      },
    },
    async (request, reply) => {
      const key = idempotencyKey(request);
      const { data, photo } = await readAssetParts(request);
      const result = await service.create(
        { id: request.userId!, log: request.log },
        key,
        data,
        photo,
      );
      return reply.code(result.status).send({ asset: result.asset });
    },
  );

  api.patch(
    "/api/assets/:id",
    {
      config: { role: "admin" },
      schema: {
        operationId: "updateAsset",
        summary: "Edit an asset (multipart: data JSON with version + optional photo)",
        consumes: ["multipart/form-data"],
        params,
        response: { 200: z.object({ asset: assetDetail }) },
      },
    },
    async (request) => {
      const { data, photo } = await readAssetParts(request);
      return {
        asset: await service.update(
          { id: request.userId!, log: request.log },
          request.params.id,
          data,
          photo,
        ),
      };
    },
  );

  api.delete(
    "/api/assets/:id",
    {
      config: { role: "admin" },
      schema: {
        operationId: "deleteAsset",
        summary: "Delete an asset",
        params,
        response: { 204: z.null() },
      },
    },
    async (request, reply) => {
      await service.remove({ id: request.userId!, log: request.log }, request.params.id);
      return reply.code(204).send(null);
    },
  );
};
