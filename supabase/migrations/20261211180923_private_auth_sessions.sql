create table if not exists public.broileros_auth_sessions (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users (id) on delete cascade,
  provider_subject text not null,
  cookie_token_hash char(64) not null,
  status text not null default 'active'
    check (status in ('active', 'revoked')),
  issued_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  rolling_expires_at timestamptz not null,
  absolute_expires_at timestamptz not null,
  encrypted_refresh_token bytea,
  encrypted_access_token bytea,
  credential_key_id text,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists
  broileros_auth_sessions_cookie_token_hash_key
  on public.broileros_auth_sessions (cookie_token_hash);

create index if not exists
  broileros_auth_sessions_auth_user_status_idx
  on public.broileros_auth_sessions (auth_user_id, status);

create index if not exists
  broileros_auth_sessions_expiry_idx
  on public.broileros_auth_sessions (rolling_expires_at, absolute_expires_at)
  where status = 'active';

alter table public.broileros_auth_sessions enable row level security;

revoke all on table public.broileros_auth_sessions from anon;
revoke all on table public.broileros_auth_sessions from authenticated;

comment on table public.broileros_auth_sessions is
  'Private BFF session registry. Browser roles have no table access.';
comment on column public.broileros_auth_sessions.cookie_token_hash is
  'SHA-256 hex digest of the opaque cookie identifier; the raw identifier is never stored.';
comment on column public.broileros_auth_sessions.encrypted_refresh_token is
  'Server-encrypted provider refresh credential; key material remains outside PostgreSQL.';
comment on column public.broileros_auth_sessions.credential_key_id is
  'Identifier for the external server-side key used to encrypt provider refresh credentials.';
