import compress from "@fastify/compress";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import helmet from "@fastify/helmet";
import fastifyStatic from "@fastify/static";
import swagger from "@fastify/swagger";
import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  type RawReplyDefaultExpression,
  type RawRequestDefaultExpression,
  type RawServerDefault,
} from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";
import type { Kysely } from "kysely";
import type { DestinationStream } from "pino";
import { createDb } from "./db/index.ts";
import type { DB } from "./db/types.ts";
import { authModule } from "./modules/auth/routes.ts";
import { authService } from "./modules/auth/service.ts";
import { assetsModule } from "./modules/assets/routes.ts";
import { categoriesModule } from "./modules/categories/routes.ts";
import { dashboardModule } from "./modules/dashboard/routes.ts";
import {
  createPhotoStore,
  MAX_PHOTO_BYTES,
  reconcilePhotos,
  type PhotoStore,
} from "./modules/files/photos.ts";
import { usersModule } from "./modules/users/routes.ts";
import { registerAccessCheck, registerOriginCheck, type Authorize } from "./platform/access.ts";
import { tileSource, type Config } from "./platform/config.ts";
import { registerErrorHandling } from "./platform/errors.ts";
import { registerHealth } from "./platform/health.ts";
import { createLogger } from "./platform/logger.ts";
import { sendProblem } from "./platform/problem.ts";
import { requireRouteRoles } from "./platform/routes.ts";

export type ZodApp = FastifyInstance<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  FastifyBaseLogger,
  ZodTypeProvider
>;
export type AppContext = { config: Config; db: Kysely<DB>; now: () => Date; photos: PhotoStore };
export type AppModule = (app: ZodApp, ctx: AppContext) => Promise<void> | void;

declare module "fastify" {
  interface FastifyRequest {
    /** Set by the auth module (T-05) once a session is loaded. */
    userId?: string;
  }
}

/**
 * PS §1 module list (F-4: explicit, no auto-loading). Each later task adds its
 * module here: auth (T-05), users (T-07), categories (T-08), assets (T-11–T-13),
 * dashboard (T-14).
 */
export const modules: AppModule[] = [
  authModule,
  usersModule,
  categoriesModule,
  assetsModule,
  dashboardModule,
];

/** B-65: room to acknowledge every asset of the approved load (10,000 ids of 39 bytes, PS §11). */
const MAX_FIELD_BYTES = 512 * 1024;

export type BuildOptions = {
  db?: Kysely<DB>;
  modules?: AppModule[];
  authorize?: Authorize;
  logStream?: DestinationStream;
  /** Injectable clock for session and throttling tests. */
  now?: () => Date;
  /** Injectable photo store (failure tests); defaults to PHOTO_DIR. */
  photoStore?: PhotoStore;
  /** FD F-04: remove orphan photos at start-up and once a day (the server turns this on). */
  reconcilePhotos?: boolean;
};

export async function buildApp(config: Config, options: BuildOptions = {}) {
  const ownsDb = !options.db;
  const db = options.db ?? createDb(config.databaseUrl);
  const ctx: AppContext = {
    config,
    db,
    now: options.now ?? (() => new Date()),
    photos: options.photoStore ?? createPhotoStore(config.photoDir),
  };

  const app = Fastify({
    loggerInstance: createLogger(config.logLevel, options.logStream),
    disableRequestLogging: true,
    trustProxy: config.trustProxy ?? false, // DEC-78: the per-IP limit needs the device's address
  });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cookie); // before the access hook, which reads the session cookie
  // ADR-011: one photo of at most 5,242,880 bytes plus the text fields (≈ 6 MB per request at most).
  await app.register(multipart, {
    limits: {
      fileSize: MAX_PHOTO_BYTES,
      files: 1,
      fields: 2,
      fieldSize: MAX_FIELD_BYTES,
      parts: 3,
    },
  });
  if (options.reconcilePhotos) {
    let timer: NodeJS.Timeout | undefined;
    const run = () =>
      reconcilePhotos(db, ctx.photos)
        .then(
          (removed) =>
            removed.length &&
            app.log.info(
              { event: "photos.reconciled", removed: removed.length },
              "orphan photos removed",
            ),
        )
        .catch((err: unknown) => app.log.error({ err }, "photo reconcile failed"));
    app.addHook("onReady", async () => {
      await run();
      timer = setInterval(run, 24 * 3_600_000);
      timer.unref();
    });
    app.addHook("onClose", async () => clearInterval(timer));
  }
  requireRouteRoles(app);
  registerErrorHandling(app, async (request, reply) => {
    const isAppPage = request.method === "GET" && !request.url.startsWith("/api");
    if (isAppPage && config.webDist) return reply.type("text/html").sendFile("index.html");
    return sendProblem(reply, 404, "not_found");
  });
  registerOriginCheck(app, config.appOrigin);
  registerAccessCheck(app, options.authorize ?? authService(ctx).authorize);

  app.addHook("onResponse", async (request, reply) => {
    request.log.info(
      {
        route: request.routeOptions.url ?? request.url,
        status: reply.statusCode,
        ms: Math.round(reply.elapsedTime),
        userId: request.userId ?? null,
      },
      "request",
    );
  });
  if (ownsDb) app.addHook("onClose", async () => db.destroy());

  await app.register(helmet, {
    hsts: false, // HSTS is sent by the HTTPS profile (Caddy, ADR-012)
    // B-70: helmet's default hides the origin, and OpenStreetMap then blocks the map tiles.
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:", tileSource(config.mapTileUrl)],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: null,
      },
    },
  });
  await app.register(compress);
  await app.register(swagger, {
    openapi: {
      openapi: "3.1.0",
      info: { title: "GeoAssets API", version: "1.0.0" },
      servers: [{ url: "/" }],
      components: {
        securitySchemes: {
          session: {
            type: "apiKey",
            in: "cookie",
            name: "ga_session",
            description: "ADR-008 server session",
          },
        },
      },
      security: [{ session: [] }],
    },
    transform: jsonSchemaTransform,
  });

  const api = app.withTypeProvider<ZodTypeProvider>();
  registerHealth(app, db);
  api.get("/api/docs/openapi.json", { config: { role: "any" }, schema: { hide: true } }, async () =>
    app.swagger(),
  );
  for (const mod of options.modules ?? modules) await mod(api, ctx);

  if (config.webDist) {
    await app.register(fastifyStatic, { root: config.webDist, prefix: "/", wildcard: true });
  }

  return app;
}
