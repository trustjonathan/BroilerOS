import Fastify, {
  type FastifyServerOptions,
} from "fastify";
import { registerErrorHandler } from "./plugins/error-handler.js";
import { healthRoutes } from "./routes/health.js";

export interface BuildAppOptions {
  logger?: FastifyServerOptions["logger"];
}

/**
 * Build the HTTP application without opening a network listener.
 * Keeping construction separate makes routes straightforward to test with
 * Fastify's in-process inject() API.
 */
export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: options.logger ?? true,
    requestIdHeader: "x-request-id",
  });

  registerErrorHandler(app);
  app.register(healthRoutes);

  return app;
}
