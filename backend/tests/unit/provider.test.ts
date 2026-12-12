import assert from "node:assert/strict";
import test from "node:test";
import {
  createRequestScopedSupabaseClient,
  SupabaseProviderIdentityVerifier,
} from "../../src/auth/provider.js";
import { SupabaseRefreshCoordinator } from "../../src/auth/provider.js";
import { encryptCredential } from "../../src/auth/credential-encryption.js";
import type { SupabaseClient } from "@supabase/supabase-js";

test("provider claim verifier rejects wrong subject and issuer", async () => {
  const fakeClient = {
    auth: {
      getClaims: async () => ({
        data: {
          claims: {
            sub: "wrong-subject",
            iss: "https://wrong.example",
            aud: "authenticated",
            exp: Math.floor(Date.now() / 1000) + 3600,
          },
        },
        error: null,
      }),
    },
  } as unknown as SupabaseClient;
  const verifier = new SupabaseProviderIdentityVerifier(
    fakeClient,
    "https://project.supabase.co/auth/v1",
    "authenticated",
  );

  assert.equal(
    await verifier.verify("synthetic-token", "expected-subject"),
    null,
  );
});

test("provider claim verifier accepts matching verified claims", async () => {
  const fakeClient = {
    auth: {
      getClaims: async () => ({
        data: {
          claims: {
            sub: "expected-subject",
            iss: "https://project.supabase.co/auth/v1",
            aud: "authenticated",
            exp: Math.floor(Date.now() / 1000) + 3600,
          },
        },
        error: null,
      }),
    },
  } as unknown as SupabaseClient;
  const verifier = new SupabaseProviderIdentityVerifier(
    fakeClient,
    "https://project.supabase.co/auth/v1",
    "authenticated",
  );

  const result = await verifier.verify(
    "synthetic-token",
    "expected-subject",
  );
  assert.equal(result?.subject, "expected-subject");
  assert.ok(result && result.expiresAt > Math.floor(Date.now() / 1000));
});

test("provider claim verifier rejects expired claims", async () => {
  const fakeClient = {
    auth: {
      getClaims: async () => ({
        data: {
          claims: {
            sub: "expected-subject",
            iss: "https://project.supabase.co/auth/v1",
            aud: "authenticated",
            exp: Math.floor(Date.now() / 1000) - 1,
          },
        },
        error: null,
      }),
    },
  } as unknown as SupabaseClient;
  const verifier = new SupabaseProviderIdentityVerifier(
    fakeClient,
    "https://project.supabase.co/auth/v1",
    "authenticated",
  );

  assert.equal(
    await verifier.verify("synthetic-token", "expected-subject"),
    null,
  );
});

test("provider claim verifier rejects wrong or missing audience", async () => {
  for (const audience of [{ aud: "unexpected" }, {}]) {
    const fakeClient = {
      auth: {
        getClaims: async () => ({
          data: {
            claims: {
              sub: "expected-subject",
              iss: "https://project.supabase.co/auth/v1",
              exp: Math.floor(Date.now() / 1000) + 3600,
              ...audience,
            },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient;
    const verifier = new SupabaseProviderIdentityVerifier(
      fakeClient,
      "https://project.supabase.co/auth/v1",
      "authenticated",
    );

    assert.equal(
      await verifier.verify("synthetic-token", "expected-subject"),
      null,
    );
  }
});

test("request-scoped Supabase client rejects missing or malformed identity", () => {
  const config = {
    url: "http://127.0.0.1:55321",
    publishableKey: "synthetic-publishable-key",
  };

  assert.equal(
    createRequestScopedSupabaseClient(config, undefined),
    null,
  );
  assert.equal(
    createRequestScopedSupabaseClient(config, ""),
    null,
  );
  assert.equal(
    createRequestScopedSupabaseClient(config, "not-a-jwt"),
    null,
  );
  assert.equal(
    createRequestScopedSupabaseClient(config, "one.two"),
    null,
  );
});

test("request-scoped Supabase client accepts a verified JWT-shaped token", () => {
  const client = createRequestScopedSupabaseClient(
    {
      url: "http://127.0.0.1:55321",
      publishableKey: "synthetic-publishable-key",
    },
    "header.payload.signature",
  );

  assert.ok(client);
});

test("refresh coordinator decrypts and refreshes a provider session", async () => {
  const key = "11".repeat(32);
  const encrypted = encryptCredential("synthetic-refresh-token", key);
  const fakeClient = {
    auth: {
      refreshSession: async ({ refresh_token }: { refresh_token: string }) => ({
        data: {
          session: refresh_token === "synthetic-refresh-token"
            ? {
                access_token: "synthetic-access-token",
                refresh_token: "synthetic-next-refresh-token",
              }
            : null,
        },
        error: null,
      }),
      getClaims: async () => ({
        data: {
          claims: { sub: "expected-subject" },
        },
        error: null,
      }),
    },
  } as unknown as SupabaseClient;
  const coordinator = new SupabaseRefreshCoordinator(fakeClient, key);

  const result = await coordinator.refresh(
    encrypted.ciphertext,
    encrypted.keyId,
  );

  assert.deepEqual(result, {
    providerSubject: "expected-subject",
    accessToken: "synthetic-access-token",
    refreshToken: "synthetic-next-refresh-token",
  });
});
