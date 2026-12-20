import { buildApp } from "./app.ts";
import { loadConfig } from "./platform/config.ts";

const config = loadConfig();
const app = await buildApp(config, { reconcilePhotos: true });

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  app.log.info({ signal }, "shutting down");
  try {
    await app.close(); // stops accepting requests, then the onClose hook closes the DB pool
    process.exit(0);
  } catch (error) {
    app.log.error({ err: error }, "shutdown failed");
    process.exit(1);
  }
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

for (const event of ["unhandledRejection", "uncaughtException"] as const) {
  process.on(event, (error) => {
    app.log.fatal({ err: error, event }, "process error");
    process.exit(1);
  });
}

await app.listen({ host: "0.0.0.0", port: config.port });
