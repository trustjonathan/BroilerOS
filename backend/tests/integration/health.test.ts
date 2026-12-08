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
  const body = response.json();

  assert.equal(response.statusCode, 404);
  assert.equal(body.error.code, "NOT_FOUND");
  assert.equal(
    body.error.message,
    "The requested resource was not found.",
  );
  assert.equal(body.error.requestId, response.headers["x-request-id"]);
  assert.ok(body.error.requestId.length > 0);
});
