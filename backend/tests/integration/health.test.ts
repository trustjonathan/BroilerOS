import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "../../src/app.js";

test("GET /health returns a minimal service health response", async (t) => {
  const app = buildApp({ logger: false });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "GET",
    url: "/health",
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), {
    status: "ok",
    service: "broileros-api",
  });
  assert.ok(response.headers["x-request-id"]);
});

test("unknown routes return a safe, request-correlated error", async (t) => {
  const app = buildApp({ logger: false });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "GET",
    url: "/not-a-real-route",
  });

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.json(), {
    error: {
      code: "NOT_FOUND",
      message: "The requested resource was not found.",
      requestId: response.json().error.requestId,
    },
  });
  assert.ok(response.json().error.requestId.length > 0);
});
