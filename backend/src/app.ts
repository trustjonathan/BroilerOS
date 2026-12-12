import Fastify, {
  type FastifyServerOptions,
} from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import cookie from "@fastify/cookie";
import { registerErrorHandlers } from "./plugins/error-handler.js";
import { healthRoutes } from "./routes/health.js";

export interface BuildAppOptions {
  logger?: FastifyServerOptions["logger"];
  corsAllowedOrigins?: string[];
}

const REDACTED_LOG_PATHS = [
  "req.headers",
  "req.headers.authorization",
  "req.headers.cookie",
  "req.headers.set-cookie",
  "res.headers.set-cookie",
  "authorization",
  "*.authorization",
  "cookie",
  "*.cookie",
  "set-cookie",
  "*.set-cookie",
  "password",
  "*.password",
  "token",
  "*.token",
  "access_token",
  "*.access_token",
  "refresh_token",
  "*.refresh_token",
  "accessToken",
  "*.accessToken",
  "refreshToken",
  "*.refreshToken",
  "session_token",
  "*.session_token",
  "sessionToken",
  "*.sessionToken",
  "id_token",
  "*.id_token",
  "idToken",
  "*.idToken",
  "api_key",
  "*.api_key",
  "apiKey",
  "*.apiKey",
  "client_secret",
  "*.client_secret",
  "clientSecret",
  "*.clientSecret",
  "secret",
  "*.secret",
];

/**
 * Build the HTTP application without opening a network listener.
 * Keeping construction separate makes routes straightforward to test with
 * Fastify's in-process inject() API.
 */
export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    bodyLimit: 1_048_576,
    logger:
      options.logger === false
        ? false
        : {
            ...(typeof options.logger === "object" ? options.logger : {}),
            redact: {
              paths: REDACTED_LOG_PATHS,
              censor: "[REDACTED]",
            },
          },
  });

  app.register(helmet, {
    contentSecurityPolicy: false,
    hsts: false,
    frameguard: { action: "deny" },
  });
  app.register(cookie);
  app.register(cors, {
    origin: options.corsAllowedOrigins ?? [],
    methods: ["GET"],
    allowedHeaders: [],
    credentials: false,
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
