import assert from "node:assert/strict";
import test from "node:test";
import { parseEnvironment } from "../../src/config/env.js";

test("uses safe local defaults when optional values are absent", () => {
  assert.deepEqual(parseEnvironment({}), {
    NODE_ENV: "development",
    HOST: "0.0.0.0",
    PORT: 3001,
    LOG_LEVEL: "info",
    CORS_ALLOWED_ORIGINS: [],
  });
});

test("parses a valid explicit environment", () => {
  assert.deepEqual(
    parseEnvironment({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: "4100",
      LOG_LEVEL: "debug",
      CORS_ALLOWED_ORIGINS: "http://localhost:5173,https://broileros.example",
    }),
    {
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 4100,
      LOG_LEVEL: "debug",
      CORS_ALLOWED_ORIGINS: [
        "http://localhost:5173",
        "https://broileros.example",
      ],
    },
  );
});

test("rejects malformed or non-canonical allowed origins", () => {
  for (const origin of [
    "*",
    "https://example.com/path",
    "https://user:password@example.com",
    "https://example.com,",
  ]) {
    assert.throws(
      () => parseEnvironment({ CORS_ALLOWED_ORIGINS: origin }),
      /CORS_ALLOWED_ORIGINS/,
    );
  }
});

test("requires HTTPS and at least one allowed origin in production", () => {
  assert.throws(
    () => parseEnvironment({ NODE_ENV: "production" }),
    /at least one approved production origin/,
  );
  assert.throws(
    () =>
      parseEnvironment({
        NODE_ENV: "production",
        CORS_ALLOWED_ORIGINS: "http://example.com",
      }),
    /production origins must use HTTPS/,
  );
});

test("rejects an unsupported runtime environment", () => {
  assert.throws(
    () => parseEnvironment({ NODE_ENV: "staging" }),
    /NODE_ENV must be/,
  );
});

test("rejects an invalid port", () => {
  assert.throws(
    () => parseEnvironment({ PORT: "70000" }),
    /PORT must be an integer/,
  );
});

test("rejects an empty host", () => {
  assert.throws(
    () => parseEnvironment({ HOST: "   " }),
    /HOST must be a non-empty/,
  );
});

test("rejects an unsupported log level", () => {
  assert.throws(
    () => parseEnvironment({ LOG_LEVEL: "verbose" }),
    /LOG_LEVEL must be one of/,
  );
});
