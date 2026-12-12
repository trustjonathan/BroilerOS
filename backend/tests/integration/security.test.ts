import assert from "node:assert/strict";
import { Writable } from "node:stream";
import test from "node:test";
import { buildApp } from "../../src/app.js";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  setSessionCookie,
} from "../../src/auth/session.js";

const allowedOrigin = "https://app.example";

test("CORS allows only configured origins without credentials", async (t) => {
  const app = buildApp({
    logger: false,
    corsAllowedOrigins: [allowedOrigin],
  });
  t.after(async () => app.close());

  const allowedResponse = await app.inject({
    method: "GET",
    url: "/health",
    headers: { origin: allowedOrigin },
  });
  const disallowedResponse = await app.inject({
    method: "GET",
    url: "/health",
    headers: { origin: "https://untrusted.example" },
  });

  assert.equal(
    allowedResponse.headers["access-control-allow-origin"],
    allowedOrigin,
  );
  assert.equal(
    allowedResponse.headers["access-control-allow-credentials"],
    undefined,
  );
  assert.equal(
    disallowedResponse.headers["access-control-allow-origin"],
    undefined,
  );
});

test("an empty CORS allowlist denies browser cross-origin access", async (t) => {
  const app = buildApp({ logger: false });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "GET",
    url: "/health",
    headers: { origin: allowedOrigin },
  });

  assert.equal(response.headers["access-control-allow-origin"], undefined);
});

test("opaque session cookies are HttpOnly and can be cleared", async (t) => {
  const app = buildApp({ logger: false });
  app.get("/test/session-set", async (_request, reply) => {
    setSessionCookie(reply, "synthetic-opaque-session", "development");
    return { ok: true };
  });
  app.get("/test/session-clear", async (_request, reply) => {
    clearSessionCookie(reply, "development");
    return { ok: true };
  });
  t.after(async () => app.close());

  const setResponse = await app.inject({
    method: "GET",
    url: "/test/session-set",
  });
  const clearResponse = await app.inject({
    method: "GET",
    url: "/test/session-clear",
  });

  const setCookie = setResponse.headers["set-cookie"];
  const clearCookie = clearResponse.headers["set-cookie"];
  assert.match(String(setCookie), new RegExp(`${SESSION_COOKIE_NAME}=synthetic-opaque-session`));
  assert.match(String(setCookie), /HttpOnly/);
  assert.match(String(setCookie), /SameSite=Lax/i);
  assert.match(String(setCookie), /Path=\//);
  assert.match(String(clearCookie), new RegExp(`${SESSION_COOKIE_NAME}=;`));
});

test("CORS preflight permits only the health API method", async (t) => {
  const app = buildApp({
    logger: false,
    corsAllowedOrigins: [allowedOrigin],
  });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "OPTIONS",
    url: "/health",
    headers: {
      origin: allowedOrigin,
      "access-control-request-method": "GET",
    },
  });

  assert.equal(response.statusCode, 204);
  assert.equal(response.headers["access-control-allow-origin"], allowedOrigin);
  assert.equal(response.headers["access-control-allow-methods"], "GET");
  assert.equal(response.headers["access-control-allow-credentials"], undefined);
  assert.equal(response.headers["access-control-allow-headers"], "");
});

test("API responses include security headers without CSP or HSTS", async (t) => {
  const app = buildApp({ logger: false });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "GET",
    url: "/health",
  });

  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["x-frame-options"], "DENY");
  assert.equal(response.headers["content-security-policy"], undefined);
  assert.equal(response.headers["strict-transport-security"], undefined);
});

test("oversized JSON receives the normalized 413 response", async (t) => {
  const app = buildApp({ logger: false });
  app.post("/body-limit", async () => ({ accepted: true }));
  t.after(async () => app.close());

  const response = await app.inject({
    method: "POST",
    url: "/body-limit",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({ value: "x".repeat(1_048_576) }),
  });

  assert.equal(response.statusCode, 413);
  assert.deepEqual(response.json(), {
    error: {
      code: "PAYLOAD_TOO_LARGE",
      message: "The request payload is too large.",
      requestId: response.headers["x-request-id"],
    },
  });
});

test("logs redact credentials and retain request-correlated failure diagnostics", async (t) => {
  let logs = "";
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      logs += chunk.toString();
      callback();
    },
  });
  const app = buildApp({
    logger: {
      level: "info",
      stream,
    },
  });
  app.post("/log-redaction", async (request, reply) => {
    request.log.info(
      {
        authorization: "synthetic-field-auth",
        cookie: "synthetic-field-cookie",
        "set-cookie": "synthetic-field-set-cookie",
        password: "synthetic-password",
        token: "synthetic-token",
        access_token: "synthetic-access-token",
        refresh_token: "synthetic-refresh-token",
        accessToken: "synthetic-accessToken",
        refreshToken: "synthetic-refreshToken",
        session_token: "synthetic-session-token",
        idToken: "synthetic-idToken",
        apiKey: "synthetic-apiKey",
        client_secret: "synthetic-client-secret",
        secret: "synthetic-secret",
      },
      "synthetic credential fields",
    );
    reply.header("set-cookie", "session=synthetic-response-cookie; HttpOnly");
    throw new Error("synthetic internal failure Bearer synthetic-error-secret");
  });
  t.after(async () => app.close());

  const response = await app.inject({
    method: "POST",
    url: "/log-redaction",
    headers: {
      authorization: "Bearer synthetic-header-auth",
      cookie: "session=synthetic-request-cookie",
      "content-type": "application/json",
    },
    payload: { sensitiveBody: "synthetic-body-secret" },
  });

  assert.equal(response.statusCode, 500);
  assert.ok(logs.includes(response.headers["x-request-id"] as string));
  assert.match(logs, /Unhandled API request error/);
  assert.match(logs, /"errorName":"Error"/);
  for (const secret of [
    "synthetic-field-auth",
    "synthetic-field-cookie",
    "synthetic-field-set-cookie",
    "synthetic-password",
    "synthetic-token",
    "synthetic-access-token",
    "synthetic-refresh-token",
    "synthetic-accessToken",
    "synthetic-refreshToken",
    "synthetic-session-token",
    "synthetic-idToken",
    "synthetic-apiKey",
    "synthetic-client-secret",
    "synthetic-secret",
    "synthetic-header-auth",
    "synthetic-request-cookie",
    "synthetic-response-cookie",
    "synthetic-body-secret",
    "synthetic-error-secret",
  ]) {
    assert.equal(logs.includes(secret), false, `log leaked ${secret}`);
  }
});
