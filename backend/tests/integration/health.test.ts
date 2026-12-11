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

test("unexpected thrown errors return a generic response without leaking details", async (t) => {
  const app = buildApp({ logger: false });
  app.get("/test-internal-error", async () => {
    throw new Error("sensitive database connection detail");
  });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "GET",
    url: "/test-internal-error",
  });
  const body = response.json();

  assert.equal(response.statusCode, 500);
  assert.equal(body.error.code, "INTERNAL_ERROR");
  assert.equal(body.error.message, "An unexpected error occurred.");
  assert.equal(body.error.requestId, response.headers["x-request-id"]);
  assert.equal(
    JSON.stringify(body).includes("sensitive database connection detail"),
    false,
  );
});
