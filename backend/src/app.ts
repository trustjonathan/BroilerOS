import Fastify, {
  type FastifyServerOptions,
} from "fastify";
import { registerErrorHandlers } from "./plugins/error-handler.js";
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
  });

  // Generate the request ID on the server. Do not trust an arbitrary
  // client-supplied correlation header as the ID used in logs.
  app.addHook("onSend", async (request, reply, payload) => {
    reply.header("x-request-id", request.id);
    return payload;
  });

  registerErrorHandlers(app);
  app.register(healthRoutes);

  return app;
}
