import { assetStatuses } from "@geoassets/shared";
import { sql } from "kysely";
import { z } from "zod";
import type { AppModule } from "../../app.ts";
import { activeAssets } from "../assets/service.ts";

const dashboard = z.object({
  total: z.number().int(),
  byCategory: z.array(z.object({ categoryId: z.string(), count: z.number().int() })),
  byStatus: z.array(z.object({ status: z.enum(assetStatuses), count: z.number().int() })),
});

/** F-12 / FD F-12: counts of active assets; every category and status listed, zeros included. */
export const dashboardModule: AppModule = (api, { db }) => {
  api.get(
    "/api/dashboard",
    {
      config: { role: "any" },
      schema: {
        operationId: "getDashboard",
        summary: "Asset counts",
        response: { 200: dashboard },
      },
    },
    async () => {
      // One snapshot for both counts, so they agree while others are saving (BRL-18, B-63).
      const { byCategory, statusRows } = await db
        .transaction()
        .setIsolationLevel("repeatable read")
        .execute(async (trx) => {
          const active = activeAssets(trx).select(["category_id", "status"]).as("a");
          return {
            byCategory: await trx
              .selectFrom("categories as c")
              .leftJoin(active, "a.category_id", "c.id")
              .select(["c.id as categoryId", sql<number>`count(a.category_id)::int`.as("count")])
              .groupBy("c.id")
              .orderBy("c.created_at")
              .execute(),
            statusRows: await activeAssets(trx)
              .select(["status", sql<number>`count(*)::int`.as("count")])
              .groupBy("status")
              .execute(),
          };
        });
      const counted = new Map(statusRows.map((r) => [r.status, r.count]));
      const byStatus = assetStatuses.map((status) => ({ status, count: counted.get(status) ?? 0 }));
      return { total: byStatus.reduce((n, s) => n + s.count, 0), byCategory, byStatus };
    },
  );
};
