import assert from "node:assert/strict";
import test from "node:test";
import { parseEnvironment } from "../../src/config/env.js";

test("uses safe local defaults when optional values are absent", () => {
  assert.deepEqual(parseEnvironment({}), {
    NODE_ENV: "development",
    HOST: "0.0.0.0",
    PORT: 3001,
    LOG_LEVEL: "info",
  });
});

test("parses a valid explicit environment", () => {
  assert.deepEqual(
    parseEnvironment({
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: "4100",
      LOG_LEVEL: "debug",
    }),
    {
      NODE_ENV: "test",
      HOST: "127.0.0.1",
      PORT: 4100,
      LOG_LEVEL: "debug",
    },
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
