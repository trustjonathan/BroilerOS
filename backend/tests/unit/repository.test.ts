import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createRequestScopedRepositoryFactory } from "../../src/data-access/repositories.js";

test("request-scoped repository factory requires a verified access token", () => {
  const factory = createRequestScopedRepositoryFactory({
    url: "http://127.0.0.1:55321",
    publishableKey: "synthetic-publishable-key",
  });

  let built = false;
  const result = factory.createRepository(undefined, (_client) => {
    built = true;
    return "unexpected";
  });

  assert.equal(result, null);
  assert.equal(built, false);
});

test("request-scoped repository factory builds only normal repositories", () => {
  const factory = createRequestScopedRepositoryFactory({
    url: "http://127.0.0.1:55321",
    publishableKey: "synthetic-publishable-key",
  });

  const result = factory.createRepository(
    "header.payload.signature",
    (client: SupabaseClient) => ({
      kind: "request-scoped",
      client,
    }),
  );

  assert.equal(result?.kind, "request-scoped");
  assert.ok(result?.client);
});
