import type { FastifyRequest } from "fastify";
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

/** F-04 (T-11); reading, editing and deleting are added by T-12 and T-13. */
export const assetsModule: AppModule = (api, ctx) => {
  const service = assetsService(ctx);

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
};
