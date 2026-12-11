import type { FastifyInstance } from "fastify";

interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}

function readHttpStatus(error: unknown): number {
  if (typeof error !== "object" || error === null || !("statusCode" in error)) {
    return 500;
  }

  const statusCode = error.statusCode;
  return typeof statusCode === "number" ? statusCode : 500;
}

function readSafeErrorName(error: unknown): string {
  if (!(error instanceof Error)) {
    return "UnknownError";
  }

  return /^[A-Za-z][A-Za-z0-9_$]{0,63}$/.test(error.name)
    ? error.name
    : "Error";
}

function toSafeErrorResponse(
  error: unknown,
  requestId: string,
): { statusCode: number; body: ApiErrorResponse } {
  const candidateStatus = readHttpStatus(error);
  const statusCode =
    candidateStatus >= 400 && candidateStatus < 500
      ? candidateStatus
      : 500;

  const code =
    statusCode === 400
      ? "VALIDATION_ERROR"
      : statusCode === 401
        ? "UNAUTHENTICATED"
        : statusCode === 403
          ? "FORBIDDEN"
          : statusCode === 404
            ? "NOT_FOUND"
            : statusCode === 409
              ? "CONFLICT"
              : statusCode === 413
                ? "PAYLOAD_TOO_LARGE"
                : statusCode === 429
                  ? "RATE_LIMITED"
                  : statusCode < 500
                    ? "REQUEST_ERROR"
                    : "INTERNAL_ERROR";

  const message =
    statusCode === 400
      ? "The request is invalid."
      : statusCode === 401
        ? "Authentication is required."
        : statusCode === 403
          ? "You are not allowed to perform this action."
          : statusCode === 404
            ? "The requested resource was not found."
            : statusCode === 409
              ? "The request conflicts with the current resource state."
              : statusCode === 413
                ? "The request payload is too large."
                : statusCode === 429
                  ? "Too many requests. Try again later."
                  : statusCode < 500
                    ? "The request could not be completed."
                    : "An unexpected error occurred.";

  return {
    statusCode,
    body: {
      error: {
        code,
        message,
        requestId,
      },
    },
  };
}

export function registerErrorHandlers(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const safeResponse = toSafeErrorResponse(error, request.id);

    if (safeResponse.statusCode >= 500) {
      request.log.error(
        {
          errorName: readSafeErrorName(error),
          requestId: request.id,
        },
        "Unhandled API request error",
      );
    }

    return reply
      .status(safeResponse.statusCode)
      .send(safeResponse.body);
  });

  // Fastify handles unmatched routes through a separate not-found handler;
  // setErrorHandler alone does not normalize these responses.
  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
        requestId: request.id,
      },
    }),
  );
}
