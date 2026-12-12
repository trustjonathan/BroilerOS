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

test("farm and house migrations enforce owner-scoped schema boundaries", async () => {
  const farmMigration = await readFile(
    new URL(
      "../../../supabase/migrations/20261212120000_farm_and_location_schema.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const houseMigration = await readFile(
    new URL(
      "../../../supabase/migrations/20261212120100_house_schema.sql",
      import.meta.url,
    ),
    "utf8",
  );

  assert.match(farmMigration, /create table public\.administrative_unit_datasets/i);
  assert.match(farmMigration, /create table public\.administrative_units/i);
  assert.match(farmMigration, /create table public\.farms/i);
  assert.match(farmMigration, /default auth\.uid\(\)/i);
  assert.match(farmMigration, /enable row level security/i);
  assert.match(farmMigration, /grant insert \(name, description/i);
  assert.match(farmMigration, /revoke all on public\.farms from anon, authenticated/i);
  assert.match(houseMigration, /create table public\.houses/i);
  assert.match(houseMigration, /generated always as \(lower\(name\)\) stored/i);
  assert.match(houseMigration, /unique \(farm_id, normalized_name\)/i);
  assert.match(houseMigration, /planned_capacity > 0/i);
  assert.match(houseMigration, /enable row level security/i);
  assert.match(houseMigration, /houses_owner_(read|insert|update)/i);
  assert.match(houseMigration, /revoke all on public\.houses from anon, authenticated/i);
});
