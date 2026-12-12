import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("private session migration uses hashed opaque identifiers and deny-all RLS", async () => {
  const migration = await readFile(
    new URL(
      "../../../supabase/migrations/20261211180923_private_auth_sessions.sql",
      import.meta.url,
    ),
    "utf8",
  );

  assert.match(migration, /cookie_token_hash char\(64\)/);
  assert.match(migration, /enable row level security/);
  assert.match(migration, /revoke all on table.*from anon/s);
  assert.match(migration, /revoke all on table.*from authenticated/s);
  assert.match(migration, /encrypted_refresh_token bytea/);
  assert.match(migration, /encrypted_access_token bytea/);
  assert.match(migration, /rolling_expires_at timestamptz/);
  assert.match(migration, /absolute_expires_at timestamptz/);
  assert.match(
    migration,
    /broileros_auth_sessions_auth_user_status_idx/,
  );
  assert.match(migration, /broileros_auth_sessions_expiry_idx/);
  assert.doesNotMatch(migration, /create policy/i);
});
