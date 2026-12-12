import assert from "node:assert/strict";
import test from "node:test";
import {
  ABSOLUTE_MAX_AGE_SECONDS,
  INACTIVITY_MAX_AGE_SECONDS,
  generateOpaqueIdentifier,
  hashOpaqueIdentifier,
  isAuthSessionActive,
  sessionCookieOptions,
} from "../../src/auth/session.js";
import {
  resolveProtectedSession,
  type ProviderIdentityVerifier,
} from "../../src/auth/request-context.js";
import type { FastifyRequest } from "fastify";
import type { FastifyReply } from "fastify";
import type { SessionRegistry } from "../../src/auth/session.js";
import { SupabaseSessionRegistry } from "../../src/auth/session.js";
import type { SupabaseClient } from "@supabase/supabase-js";

test("opaque identifiers are hashed and generated with no embedded credential", () => {
  const identifier = generateOpaqueIdentifier();
  const hash = hashOpaqueIdentifier(identifier);

  assert.equal(identifier.length > 32, true);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, identifier);
  assert.equal(hashOpaqueIdentifier(identifier), hash);
});

test("session expiry limits use the adopted rolling and absolute policies", () => {
  assert.equal(INACTIVITY_MAX_AGE_SECONDS, 90 * 24 * 60 * 60);
  assert.equal(ABSOLUTE_MAX_AGE_SECONDS, 180 * 24 * 60 * 60);
});

test("absolute expiry fails closed independently of rolling expiry", () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "synthetic-provider-subject",
    status: "active" as const,
    issuedAt: "2026-04-11T10:00:00.000Z",
    lastActiveAt: "2026-12-11T11:00:00.000Z",
    rollingExpiresAt: "2027-03-11T12:00:00.000Z",
    absoluteExpiresAt: "2026-12-11T11:59:59.000Z",
    revokedAt: null,
  };

  assert.equal(isAuthSessionActive(record, now), false);
});

test("session cookie is HttpOnly, host-scoped, and Secure only in production", () => {
  const developmentOptions = sessionCookieOptions("development");
  const productionOptions = sessionCookieOptions("production");

  assert.equal(developmentOptions.httpOnly, true);
  assert.equal(developmentOptions.secure, false);
  assert.equal(developmentOptions.sameSite, "lax");
  assert.equal(developmentOptions.path, "/");
  assert.equal(developmentOptions.maxAge, INACTIVITY_MAX_AGE_SECONDS);
  assert.equal(productionOptions.secure, true);
});

test("expired or revoked registry state fails closed", () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const base = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "synthetic-provider-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-11T11:00:00.000Z",
    rollingExpiresAt: "2026-12-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-11T12:00:00.000Z",
    revokedAt: null,
  };

  assert.equal(isAuthSessionActive(base, now), true);
  assert.equal(
    isAuthSessionActive(
      { ...base, rollingExpiresAt: "2026-12-11T11:59:59.000Z" },
      now,
    ),
    false,
  );
  assert.equal(
    isAuthSessionActive({ ...base, status: "revoked" }, now),
    false,
  );
});

test("protected resolution derives identity and refreshes activity", async () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "synthetic-provider-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-11T11:00:00.000Z",
    rollingExpiresAt: "2026-12-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-11T12:00:00.000Z",
    revokedAt: null,
  };
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => true,
    revokeAll: async () => undefined,
    rotateAfterRefresh: async () => null,
  };
  const verifier: ProviderIdentityVerifier = {
    verify: async () => ({
      subject: record.providerSubject,
      expiresAt: Math.floor(now.getTime() / 1000) + 3600,
    }),
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  const reply = {
    clearCookie: () => reply,
    setCookie: () => reply,
  } as unknown as FastifyReply;
  let verificationCall = 0;

  const resolution = await resolveProtectedSession({
    request,
    reply,
    registry,
    nodeEnv: "test",
    providerVerifier: verifier,
    accessToken: "synthetic-access-token",
    now,
  });

  assert.deepEqual(resolution, {
    status: "resolved",
    identity: {
      authUserId: record.authUserId,
      providerSubject: record.providerSubject,
      sessionId: record.id,
    },
  });
});

test("provider-invalid resolution revokes and clears the session", async () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "synthetic-provider-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-11T11:00:00.000Z",
    rollingExpiresAt: "2026-12-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-11T12:00:00.000Z",
    revokedAt: null,
  };
  let revoked = false;
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => {
      revoked = true;
      return true;
    },
    revokeAll: async () => undefined,
    rotateAfterRefresh: async () => null,
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  let cleared = false;
  const reply = {
    clearCookie: () => {
      cleared = true;
      return reply;
    },
  } as unknown as FastifyReply;

  const resolution = await resolveProtectedSession({
    request,
    reply,
    registry,
    nodeEnv: "test",
    providerVerifier: {
      verify: async () => null,
    },
    accessToken: "synthetic-access-token",
    now,
  });

  assert.deepEqual(resolution, { status: "provider-invalid" });
  assert.equal(revoked, true);
  assert.equal(cleared, true);
});

test("session creation refuses plaintext refresh credentials without a key", async () => {
  const fakeClient = {
    from: () => ({
      insert: () => ({
        select: () => ({
          single: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  } as unknown as SupabaseClient;
  const registry = new SupabaseSessionRegistry(fakeClient);

  await assert.rejects(
    registry.create({
      authUserId: "00000000-0000-4000-8000-000000000002",
      providerSubject: "synthetic-provider-subject",
      refreshToken: "synthetic-refresh-token",
    }),
    /key is unavailable/,
  );
});

test("refresh subject mismatch fails closed and does not rotate", async () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "expected-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-11T11:00:00.000Z",
    rollingExpiresAt: "2026-12-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-11T12:00:00.000Z",
    revokedAt: null,
  };
  let revoked = false;
  let rotated = false;
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => {
      revoked = true;
      return true;
    },
    revokeAll: async () => undefined,
    rotateAfterRefresh: async () => {
      rotated = true;
      return null;
    },
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  const reply = {
    clearCookie: () => reply,
  } as unknown as FastifyReply;
  let verificationCall = 0;

  const resolution = await resolveProtectedSession({
    request,
    reply,
    registry,
    nodeEnv: "test",
    accessToken: "synthetic-access-token",
    providerVerifier: {
      verify: async (_accessToken, expectedSubject) => {
        verificationCall += 1;
        if (verificationCall === 1) {
          return null;
        }
        return {
          subject: "unexpected-subject",
          expiresAt: Math.floor(now.getTime() / 1000) + 3600,
        };
      },
    },
    refreshCoordinator: {
      refresh: async () => ({
        providerSubject: "unexpected-subject",
        accessToken: "synthetic-new-access-token",
        refreshToken: "synthetic-new-refresh-token",
      }),
    },
    encryptedRefreshToken: new Uint8Array([1, 2, 3]),
    credentialKeyId: "session-credential-v1",
    credentialEncryptionKeyHex: "11".repeat(32),
    now,
  });

  assert.equal(resolution.status, "refresh-failed");
  assert.equal(rotated, false);
  assert.equal(revoked, true);
});

test("rotateAfterRefresh persists ciphertext and rotates the opaque hash", async () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  let credentialKeyId: unknown = null;
  let encryptedRefreshToken: unknown = null;
  let updatedHash = "";
  const row = {
    id: "00000000-0000-4000-8000-000000000001",
    auth_user_id: "00000000-0000-4000-8000-000000000002",
    provider_subject: "expected-subject",
    cookie_token_hash: "oldhash",
    status: "active",
    issued_at: "2026-12-11T10:00:00.000Z",
    last_active_at: "2026-12-11T11:00:00.000Z",
    rolling_expires_at: "2026-12-12T12:00:00.000Z",
    absolute_expires_at: "2027-06-11T12:00:00.000Z",
    revoked_at: null,
  };
  let stage: "select" | "update" = "select";
  interface TestChain {
    select: () => TestChain;
    update: (payload: Record<string, unknown>) => TestChain;
    eq: (...args: unknown[]) => TestChain;
    maybeSingle: () => Promise<{
      data: Record<string, unknown> | null;
      error: null;
    }>;
  }
  const chain = {} as TestChain;
  chain.select = () => {
    stage = "select";
    return chain;
  };
  chain.update = (payload: Record<string, unknown>) => {
    stage = "update";
    credentialKeyId = payload.credential_key_id;
    encryptedRefreshToken = payload.encrypted_refresh_token;
    return chain;
  };
  chain.eq = (...args: unknown[]) => {
    const column = String(args[0]);
    const value = args[1];
    if (column === "cookie_token_hash") {
      updatedHash = String(value);
    }
    return chain;
  };
  chain.maybeSingle = async () => ({
    data: stage === "update"
      ? {
          ...row,
          credential_key_id: credentialKeyId,
          encrypted_refresh_token: encryptedRefreshToken,
        }
      : row,
    error: null,
  });
  const fakeClient = {
    from: () => chain,
  } as unknown as SupabaseClient;
  const registry = new SupabaseSessionRegistry(fakeClient);

  const result = await registry.rotateAfterRefresh(
    "synthetic-cookie",
    "expected-subject",
    new Uint8Array([1, 2, 3]),
    new Uint8Array([4, 5, 6]),
    "session-credential-v1",
    now,
  );

  assert.ok(result);
  assert.equal(result.cookieIdentifier.length > 32, true);
  assert.equal(credentialKeyId, "session-credential-v1");
  assert.equal(Buffer.isBuffer(encryptedRefreshToken), true);
  assert.equal(updatedHash, hashOpaqueIdentifier("synthetic-cookie"));
});

test("revokeAll updates every active session for an account", async () => {
  let eqCount = 0;
  let revokedStatus: unknown = null;
  interface RevokeChain {
    update: (payload: Record<string, unknown>) => RevokeChain;
    eq: (...args: unknown[]) => RevokeChain;
  }
  const chain = {} as RevokeChain;
  chain.update = (payload: Record<string, unknown>) => {
    revokedStatus = payload.status;
    return chain;
  };
  chain.eq = () => {
    eqCount += 1;
    return chain;
  };
  const fakeClient = {
    from: () => chain,
  } as unknown as SupabaseClient;
  const registry = new SupabaseSessionRegistry(fakeClient);

  await registry.revokeAll(
    "00000000-0000-4000-8000-000000000002",
    new Date("2026-12-11T12:00:00.000Z"),
  );

  assert.equal(eqCount, 2);
  assert.equal(revokedStatus, "revoked");
});

test("successful refresh rotates and resolves verified identity", async () => {
  const now = new Date("2026-12-11T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "expected-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-11T11:00:00.000Z",
    rollingExpiresAt: "2026-12-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-11T12:00:00.000Z",
    revokedAt: null,
  };
  let verificationCount = 0;
  let rotateCount = 0;
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => true,
    revokeAll: async () => undefined,
    rotateAfterRefresh: async () => {
      rotateCount += 1;
      return {
        record,
        cookieIdentifier: "rotated-synthetic-cookie",
      };
    },
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  const reply = {
    clearCookie: () => reply,
    setCookie: () => reply,
  } as unknown as FastifyReply;

  const resolution = await resolveProtectedSession({
    request,
    reply,
    registry,
    nodeEnv: "test",
    accessToken: "expired-synthetic-access-token",
    providerVerifier: {
      verify: async () => {
        verificationCount += 1;
        return verificationCount === 1
          ? null
          : {
              subject: "expected-subject",
              expiresAt: Math.floor(now.getTime() / 1000) + 3600,
            };
      },
    },
    refreshCoordinator: {
      refresh: async () => ({
        providerSubject: "expected-subject",
        accessToken: "new-synthetic-access-token",
        refreshToken: "new-synthetic-refresh-token",
      }),
    },
    encryptedRefreshToken: new Uint8Array([1, 2, 3]),
    credentialKeyId: "session-credential-v1",
    credentialEncryptionKeyHex: "11".repeat(32),
    now,
  });

  assert.equal(resolution.status, "resolved");
  assert.equal(rotateCount, 1);
});

test("missing access token can use persisted refresh credential", async () => {
  const now = new Date("2026-12-12T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "expected-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-12T11:00:00.000Z",
    rollingExpiresAt: "2027-03-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-12T12:00:00.000Z",
    revokedAt: null,
  };
  let refreshCalled = false;
  let rotateCalled = false;
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => true,
    revokeAll: async () => undefined,
    getProviderCredentials: async () => ({
      encryptedRefreshToken: new Uint8Array([1, 2, 3]),
      credentialKeyId: "session-credential-v1",
    }),
    rotateAfterRefresh: async () => {
      rotateCalled = true;
      return {
        record,
        cookieIdentifier: "rotated-synthetic-cookie",
      };
    },
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  const reply = {
    clearCookie: () => reply,
    setCookie: () => reply,
  } as unknown as FastifyReply;

  const resolution = await resolveProtectedSession({
    request,
    reply,
    registry,
    nodeEnv: "test",
    providerVerifier: {
      verify: async () => ({
        subject: "expected-subject",
        expiresAt: Math.floor(now.getTime() / 1000) + 3600,
      }),
    },
    refreshCoordinator: {
      refresh: async () => {
        refreshCalled = true;
        return {
          providerSubject: "expected-subject",
          accessToken: "new-synthetic-access-token",
          refreshToken: "new-synthetic-refresh-token",
        };
      },
    },
    credentialEncryptionKeyHex: "11".repeat(32),
    now,
  });

  assert.equal(resolution.status, "resolved");
  assert.equal(refreshCalled, true);
  assert.equal(rotateCalled, true);
});

test("provider refresh rejection revokes and clears the session", async () => {
  const now = new Date("2026-12-12T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "expected-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-12T11:00:00.000Z",
    rollingExpiresAt: "2027-03-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-12T12:00:00.000Z",
    revokedAt: null,
  };
  let revoked = false;
  let cleared = false;
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => {
      revoked = true;
      return true;
    },
    revokeAll: async () => undefined,
    getProviderCredentials: async () => ({
      encryptedRefreshToken: new Uint8Array([1, 2, 3]),
      credentialKeyId: "session-credential-v1",
    }),
    rotateAfterRefresh: async () => null,
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  const reply = {
    clearCookie: () => {
      cleared = true;
      return reply;
    },
  } as unknown as FastifyReply;

  const resolution = await resolveProtectedSession({
    request,
    reply,
    registry,
    nodeEnv: "test",
    providerVerifier: {
      verify: async () => {
        throw new Error("provider verifier rejection");
      },
    },
    refreshCoordinator: {
      refresh: async () => ({
        providerSubject: "expected-subject",
        accessToken: "synthetic-access-token",
        refreshToken: "synthetic-refresh-token",
      }),
    },
    credentialEncryptionKeyHex: "11".repeat(32),
    now,
  });

  assert.equal(resolution.status, "refresh-failed");
  assert.equal(revoked, true);
  assert.equal(cleared, true);
});

test("session cookie is cleared when registry revocation rejects", async () => {
  const now = new Date("2026-12-12T12:00:00.000Z");
  const record = {
    id: "00000000-0000-4000-8000-000000000001",
    authUserId: "00000000-0000-4000-8000-000000000002",
    providerSubject: "expected-subject",
    status: "active" as const,
    issuedAt: "2026-12-11T10:00:00.000Z",
    lastActiveAt: "2026-12-12T11:00:00.000Z",
    rollingExpiresAt: "2027-03-12T12:00:00.000Z",
    absoluteExpiresAt: "2027-06-12T12:00:00.000Z",
    revokedAt: null,
  };
  let cleared = false;
  const registry: SessionRegistry = {
    create: async () => {
      throw new Error("not used");
    },
    findActive: async () => record,
    touch: async () => record,
    revoke: async () => {
      throw new Error("registry unavailable");
    },
    revokeAll: async () => undefined,
    getProviderCredentials: async () => ({
      encryptedRefreshToken: new Uint8Array([1, 2, 3]),
      credentialKeyId: "session-credential-v1",
    }),
    rotateAfterRefresh: async () => null,
  };
  const request = {
    cookies: { broileros_session: "synthetic-cookie" },
  } as unknown as FastifyRequest;
  const reply = {
    clearCookie: () => {
      cleared = true;
      return reply;
    },
  } as unknown as FastifyReply;

  await assert.rejects(
    resolveProtectedSession({
      request,
      reply,
      registry,
      nodeEnv: "test",
      providerVerifier: {
        verify: async () => {
          throw new Error("provider verifier rejection");
        },
      },
      refreshCoordinator: {
        refresh: async () => ({
          providerSubject: "expected-subject",
          accessToken: "synthetic-access-token",
          refreshToken: "synthetic-refresh-token",
        }),
      },
      credentialEncryptionKeyHex: "11".repeat(32),
      now,
    }),
    /registry unavailable/,
  );
  assert.equal(cleared, true);
});
