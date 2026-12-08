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

  return {
    NODE_ENV: nodeEnv as NodeEnvironment,
    HOST: host,
    PORT: port,
    LOG_LEVEL: logLevel as LogLevel,
  };
}
