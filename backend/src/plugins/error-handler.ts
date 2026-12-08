import type { FastifyError, FastifyInstance } from "fastify";

interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
}

function toSafeErrorResponse(
  error: FastifyError,
  requestId: string,
): { statusCode: number; body: ApiErrorResponse } {
  const candidateStatus = error.statusCode ?? 500;
  const statusCode =
    candidateStatus >= 400 && candidateStatus < 500
      ? candidateStatus
      : 500;

  const code =
    statusCode === 400
      ? "VALIDATION_ERROR"
      : statusCode === 404
        ? "NOT_FOUND"
        : statusCode === 413
          ? "PAYLOAD_TOO_LARGE"
          : statusCode === 429
            ? "RATE_LIMITED"
            : "INTERNAL_ERROR";

  const message =
    statusCode === 400
      ? "The request is invalid."
      : statusCode === 404
        ? "The requested resource was not found."
        : statusCode === 413
          ? "The request payload is too large."
          : statusCode === 429
            ? "Too many requests. Try again later."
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

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    const safeResponse = toSafeErrorResponse(error, request.id);

    if (safeResponse.statusCode >= 500) {
      request.log.error(
        { err: error, requestId: request.id },
        "Unhandled API request error",
      );
    }

    return reply
      .status(safeResponse.statusCode)
      .send(safeResponse.body);
  });
}
