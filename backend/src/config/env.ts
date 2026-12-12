export type NodeEnvironment = "development" | "test" | "production";
export type LogLevel =
  | "fatal"
  | "error"
  | "warn"
  | "info"
  | "debug"
  | "trace"
  | "silent";

export interface AppEnvironment {
  NODE_ENV: NodeEnvironment;
  HOST: string;
  PORT: number;
  LOG_LEVEL: LogLevel;
  CORS_ALLOWED_ORIGINS: string[];
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  SESSION_CREDENTIAL_ENCRYPTION_KEY?: string;
}

const NODE_ENVIRONMENTS: readonly NodeEnvironment[] = [
  "development",
  "test",
  "production",
];

const LOG_LEVELS: readonly LogLevel[] = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
];

function parseAllowedOrigins(
  value: string | undefined,
  nodeEnv: NodeEnvironment,
): string[] {
  const rawOrigins = value?.trim() ?? "";
  const origins =
    rawOrigins === ""
      ? []
      : rawOrigins.split(",").map((origin) => origin.trim());

  if (origins.some((origin) => origin.length === 0)) {
    throw new Error("CORS_ALLOWED_ORIGINS must contain only non-empty origins.");
  }

  for (const origin of origins) {
    let parsedOrigin: URL;
    try {
      parsedOrigin = new URL(origin);
    } catch {
      throw new Error("CORS_ALLOWED_ORIGINS must contain valid exact origins.");
    }

    if (
      parsedOrigin.origin !== origin ||
      !["http:", "https:"].includes(parsedOrigin.protocol) ||
      (nodeEnv === "production" && parsedOrigin.protocol !== "https:")
    ) {
      throw new Error(
        "CORS_ALLOWED_ORIGINS must contain canonical origins; production origins must use HTTPS.",
      );
    }
  }

  if (nodeEnv === "production" && origins.length === 0) {
    throw new Error(
      "CORS_ALLOWED_ORIGINS must contain at least one approved production origin.",
    );
  }

  return [...new Set(origins)];
}

function parseSupabaseConfig(
  source: NodeJS.ProcessEnv,
  nodeEnv: NodeEnvironment,
): Pick<
  AppEnvironment,
  "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY"
> {
  const supabaseUrl = source.SUPABASE_URL?.trim();
  const publishableKey = source.SUPABASE_PUBLISHABLE_KEY?.trim();
  const secretKey = source.SUPABASE_SECRET_KEY?.trim();
  const credentialKey = source.SESSION_CREDENTIAL_ENCRYPTION_KEY?.trim();

  if (nodeEnv === "production") {
    if (!supabaseUrl) {
      throw new Error("SUPABASE_URL is required in production.");
    }
    if (!publishableKey) {
      throw new Error("SUPABASE_PUBLISHABLE_KEY is required in production.");
    }
    if (!secretKey) {
      throw new Error("SUPABASE_SECRET_KEY is required in production.");
    }
    if (!credentialKey) {
      throw new Error(
        "SESSION_CREDENTIAL_ENCRYPTION_KEY is required in production.",
      );
    }
  }

  if (supabaseUrl) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(supabaseUrl);
    } catch {
      throw new Error("SUPABASE_URL must be a valid absolute URL.");
    }
    if (
      parsedUrl.origin !== supabaseUrl ||
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      (nodeEnv === "production" && parsedUrl.protocol !== "https:")
    ) {
      throw new Error(
        "SUPABASE_URL must be an exact HTTP(S) origin; production URLs must use HTTPS.",
      );
    }
  }

  if (publishableKey && publishableKey.length < 20) {
    throw new Error("SUPABASE_PUBLISHABLE_KEY is invalid.");
  }
  if (secretKey && secretKey.length < 20) {
    throw new Error("SUPABASE_SECRET_KEY is invalid.");
  }
  if (credentialKey) {
    if (!/^[0-9a-fA-F]{64}$/.test(credentialKey)) {
      throw new Error(
        "SESSION_CREDENTIAL_ENCRYPTION_KEY must be a 32-byte hex key.",
      );
    }
  }

  return {
    ...(supabaseUrl ? { SUPABASE_URL: supabaseUrl } : {}),
    ...(publishableKey ? { SUPABASE_PUBLISHABLE_KEY: publishableKey } : {}),
    ...(secretKey ? { SUPABASE_SECRET_KEY: secretKey } : {}),
    ...(credentialKey
      ? { SESSION_CREDENTIAL_ENCRYPTION_KEY: credentialKey }
      : {}),
  };
}

/**
 * Parse only the configuration required by the HTTP process.
 *
 * Secrets and external-service credentials are deliberately absent until the
 * feature that needs them is designed and tested.
 */
export function parseEnvironment(
  source: NodeJS.ProcessEnv,
): AppEnvironment {
  const nodeEnv = source.NODE_ENV ?? "development";
  if (!NODE_ENVIRONMENTS.includes(nodeEnv as NodeEnvironment)) {
    throw new Error(
      "NODE_ENV must be development, test, or production.",
    );
  }

  const host = source.HOST ?? "0.0.0.0";
  if (host.trim().length === 0) {
    throw new Error("HOST must be a non-empty hostname or IP address.");
  }

  const rawPort = source.PORT ?? "3001";
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  const logLevel = source.LOG_LEVEL ?? "info";
  if (!LOG_LEVELS.includes(logLevel as LogLevel)) {
    throw new Error(
      "LOG_LEVEL must be one of fatal, error, warn, info, debug, trace, or silent.",
    );
  }

  const allowedOrigins = parseAllowedOrigins(
    source.CORS_ALLOWED_ORIGINS,
    nodeEnv as NodeEnvironment,
  );
  const supabaseConfig = parseSupabaseConfig(
    source,
    nodeEnv as NodeEnvironment,
  );

  return {
    NODE_ENV: nodeEnv as NodeEnvironment,
    HOST: host,
    PORT: port,
    LOG_LEVEL: logLevel as LogLevel,
    CORS_ALLOWED_ORIGINS: allowedOrigins,
    ...supabaseConfig,
  };
}
