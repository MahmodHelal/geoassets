import { sql, type Kysely } from "kysely";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { DB } from "../db/types.ts";
import { sendProblem } from "./problem.ts";

export function registerHealth(app: FastifyInstance, db: Kysely<DB>) {
  app.get(
    "/api/health",
    {
      config: { role: "public" },
      schema: {
        operationId: "getHealth",
        summary: "Liveness and database check",
        security: [],
        response: {
          200: z.object({ status: z.literal("ok"), db: z.literal("ok") }),
          503: z.object({
            type: z.string(),
            title: z.string(),
            status: z.number(),
            code: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      try {
        await sql`SELECT 1`.execute(db);
        return { status: "ok" as const, db: "ok" as const };
      } catch (error) {
        request.log.warn({ err: error }, "health: database unavailable");
        return sendProblem(reply, 503, "service_unavailable");
      }
    },
  );
}
