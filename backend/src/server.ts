import { buildApp } from "./app.js";
import { parseEnvironment } from "./config/env.js";

export async function startServer(): Promise<void> {
  const environment = parseEnvironment(process.env);
  const app = buildApp({
    logger: {
      level: environment.LOG_LEVEL,
    },
    corsAllowedOrigins: environment.CORS_ALLOWED_ORIGINS,
  });

  await app.listen({
    host: environment.HOST,
    port: environment.PORT,
  });

  app.log.info(
    {
      host: environment.HOST,
      port: environment.PORT,
      environment: environment.NODE_ENV,
    },
    "BroilerOS API started",
  );

  let isShuttingDown = false;

  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;
    app.log.info({ signal }, "Graceful shutdown requested");

    try {
      await app.close();
    } catch (error) {
      app.log.error({ err: error }, "API shutdown failed");
      process.exitCode = 1;
    }
  };

  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

void startServer().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Unknown startup failure";

  // Configuration/startup errors are intentionally concise; do not dump
  // environment values or arbitrary objects to standard output.
  console.error("BroilerOS API failed to start:", message);
  process.exitCode = 1;
});
