import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply } from "fastify";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NodeEnvironment } from "../config/env.js";
import { encryptCredential } from "./credential-encryption.js";

export const SESSION_COOKIE_NAME = "broileros_session";
export const INACTIVITY_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;
export const ABSOLUTE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;

export interface AuthSessionRecord {
  id: string;
  authUserId: string;
  providerSubject: string;
  status: "active" | "revoked";
  issuedAt: string;
  lastActiveAt: string;
  rollingExpiresAt: string;
  absoluteExpiresAt: string;
  revokedAt: string | null;
}

export interface CreateAuthSessionInput {
  authUserId: string;
  providerSubject: string;
  refreshToken?: string;
  now?: Date;
}

export interface SessionRegistry {
  create(input: CreateAuthSessionInput): Promise<{ record: AuthSessionRecord; cookieIdentifier: string }>;
  findActive(cookieIdentifier: string, now?: Date): Promise<AuthSessionRecord | null>;
  touch(cookieIdentifier: string, now?: Date): Promise<AuthSessionRecord | null>;
  revoke(cookieIdentifier: string, now?: Date): Promise<boolean>;
  revokeAll(authUserId: string, now?: Date): Promise<void>;
  getProviderCredentials?(cookieIdentifier: string, now?: Date): Promise<{
    encryptedRefreshToken: Uint8Array;
    credentialKeyId: string;
  } | null>;
  rotateAfterRefresh(
    cookieIdentifier: string,
    providerSubject: string,
    encryptedAccessToken: Uint8Array,
    encryptedRefreshToken: Uint8Array,
    credentialKeyId: string,
    now?: Date,
  ): Promise<{ record: AuthSessionRecord; cookieIdentifier: string } | null>;
}

interface SessionRow {
  id: string;
  auth_user_id: string;
  provider_subject: string;
  cookie_token_hash: string;
  status: "active" | "revoked";
  issued_at: string;
  last_active_at: string;
  rolling_expires_at: string;
  absolute_expires_at: string;
  revoked_at: string | null;
}

export function hashOpaqueIdentifier(cookieIdentifier: string): string {
  return createHash("sha256").update(cookieIdentifier, "utf8").digest("hex");
}

export function generateOpaqueIdentifier(): string {
  return randomBytes(32).toString("base64url");
}

export function isAuthSessionActive(
  record: AuthSessionRecord,
  now = new Date(),
): boolean {
  return (
    record.status === "active" &&
    new Date(record.rollingExpiresAt).getTime() > now.getTime() &&
    new Date(record.absoluteExpiresAt).getTime() > now.getTime()
  );
}

export function sessionCookieOptions(nodeEnv: NodeEnvironment) {
  return {
    path: "/",
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: "lax" as const,
    maxAge: INACTIVITY_MAX_AGE_SECONDS,
  };
}

function mapSessionRow(row: SessionRow): AuthSessionRecord {
  return {
    id: row.id,
    authUserId: row.auth_user_id,
    providerSubject: row.provider_subject,
    status: row.status,
    issuedAt: row.issued_at,
    lastActiveAt: row.last_active_at,
    rollingExpiresAt: row.rolling_expires_at,
    absoluteExpiresAt: row.absolute_expires_at,
    revokedAt: row.revoked_at,
  };
}

export class SupabaseSessionRegistry implements SessionRegistry {
  constructor(
    private readonly client: SupabaseClient,
    private readonly credentialEncryptionKeyHex?: string,
  ) {}

  async create(input: CreateAuthSessionInput): Promise<{ record: AuthSessionRecord; cookieIdentifier: string }> {
    const now = input.now ?? new Date();
    const cookieIdentifier = generateOpaqueIdentifier();
    const issuedAt = now.toISOString();
    const rollingExpiresAt = new Date(
      now.getTime() + INACTIVITY_MAX_AGE_SECONDS * 1000,
    ).toISOString();
    const absoluteExpiresAt = new Date(
      now.getTime() + ABSOLUTE_MAX_AGE_SECONDS * 1000,
    ).toISOString();

    let encryptedRefreshToken: Uint8Array | null = null;
    let credentialKeyId: string | null = null;
    if (input.refreshToken !== undefined) {
      if (!this.credentialEncryptionKeyHex) {
        throw new Error("Provider refresh credential key is unavailable.");
      }
      const encrypted = encryptCredential(
        input.refreshToken,
        this.credentialEncryptionKeyHex,
      );
      encryptedRefreshToken = encrypted.ciphertext;
      credentialKeyId = encrypted.keyId;
    }

    const { data, error } = await this.client
      .from("broileros_auth_sessions")
      .insert({
        auth_user_id: input.authUserId,
        provider_subject: input.providerSubject,
        cookie_token_hash: hashOpaqueIdentifier(cookieIdentifier),
        status: "active",
        issued_at: issuedAt,
        last_active_at: issuedAt,
        rolling_expires_at: rollingExpiresAt,
        absolute_expires_at: absoluteExpiresAt,
        encrypted_refresh_token: encryptedRefreshToken
          ? Buffer.from(encryptedRefreshToken)
          : null,
        credential_key_id: credentialKeyId,
      })
      .select()
      .single();

    if (error) {
      throw new Error("The server could not create the authenticated session.");
    }

    return {
      record: mapSessionRow(data as unknown as SessionRow),
      cookieIdentifier,
    };
  }

  async findActive(cookieIdentifier: string, now = new Date()):
    Promise<AuthSessionRecord | null> {
    const { data, error } = await this.client
      .from("broileros_auth_sessions")
      .select("*")
      .eq("cookie_token_hash", hashOpaqueIdentifier(cookieIdentifier))
      .maybeSingle();

    if (error) {
      throw new Error("The server could not resolve the authenticated session.");
    }
    if (!data) {
      return null;
    }

    const row = data as unknown as SessionRow;
    const record = mapSessionRow(row);
    if (!isAuthSessionActive(record, now)) {
      return null;
    }
    return record;
  }

  async touch(cookieIdentifier: string, now = new Date()):
    Promise<AuthSessionRecord | null> {
    const active = await this.findActive(cookieIdentifier, now);
    if (!active) {
      return null;
    }

    const rollingExpiresAt = new Date(
      now.getTime() + INACTIVITY_MAX_AGE_SECONDS * 1000,
    ).toISOString();
    const hash = hashOpaqueIdentifier(cookieIdentifier);
    const { data, error } = await this.client
      .from("broileros_auth_sessions")
      .update({
        last_active_at: now.toISOString(),
        rolling_expires_at: rollingExpiresAt,
        updated_at: now.toISOString(),
      })
      .eq("cookie_token_hash", hash)
      .eq("status", "active")
      .select()
      .maybeSingle();

    if (error) {
      throw new Error("The server could not renew the authenticated session.");
    }
    return data ? mapSessionRow(data as unknown as SessionRow) : null;
  }

  async revoke(cookieIdentifier: string, now = new Date()):
    Promise<boolean> {
    const hash = hashOpaqueIdentifier(cookieIdentifier);
    const { data, error } = await this.client
      .from("broileros_auth_sessions")
      .update({
        status: "revoked",
        revoked_at: now.toISOString(),
        updated_at: now.toISOString(),
      })
      .eq("cookie_token_hash", hash)
      .eq("status", "active")
      .select("id")
      .maybeSingle();

    if (error) {
      throw new Error("The server could not revoke the authenticated session.");
    }
    return data !== null;
  }

  async revokeAll(authUserId: string, now = new Date()):
    Promise<void> {
    const { error } = await this.client
      .from("broileros_auth_sessions")
      .update({
        status: "revoked",
        revoked_at: now.toISOString(),
        updated_at: now.toISOString(),
      })
      .eq("auth_user_id", authUserId)
      .eq("status", "active");

    if (error) {
      throw new Error("The server could not revoke all authenticated sessions.");
    }
  }

  async getProviderCredentials(
    cookieIdentifier: string,
    now = new Date(),
  ): Promise<{
    encryptedRefreshToken: Uint8Array;
    credentialKeyId: string;
  } | null> {
    const active = await this.findActive(cookieIdentifier, now);
    if (!active) {
      return null;
    }
    const { data, error } = await this.client
      .from("broileros_auth_sessions")
      .select("encrypted_refresh_token,credential_key_id")
      .eq("cookie_token_hash", hashOpaqueIdentifier(cookieIdentifier))
      .eq("status", "active")
      .maybeSingle();
    if (error || !data) {
      return null;
    }
    const row = data as unknown as {
      encrypted_refresh_token: Uint8Array | null;
      credential_key_id: string | null;
    };
    if (!row.encrypted_refresh_token || !row.credential_key_id) {
      return null;
    }
    return {
      encryptedRefreshToken: Buffer.from(row.encrypted_refresh_token),
      credentialKeyId: row.credential_key_id,
    };
  }

  async rotateAfterRefresh(
    cookieIdentifier: string,
    providerSubject: string,
    encryptedAccessToken: Uint8Array,
    encryptedRefreshToken: Uint8Array,
    credentialKeyId: string,
    now = new Date(),
  ): Promise<{ record: AuthSessionRecord; cookieIdentifier: string } | null> {
    const active = await this.findActive(cookieIdentifier, now);
    if (!active || active.providerSubject !== providerSubject) {
      return null;
    }

    const nextCookieIdentifier = generateOpaqueIdentifier();
    const rollingExpiresAt = new Date(
      now.getTime() + INACTIVITY_MAX_AGE_SECONDS * 1000,
    ).toISOString();
    const { data, error } = await this.client
      .from("broileros_auth_sessions")
      .update({
        cookie_token_hash: hashOpaqueIdentifier(nextCookieIdentifier),
        provider_subject: providerSubject,
        encrypted_access_token: Buffer.from(encryptedAccessToken),
        encrypted_refresh_token: Buffer.from(encryptedRefreshToken),
        credential_key_id: credentialKeyId,
        last_active_at: now.toISOString(),
        rolling_expires_at: rollingExpiresAt,
        updated_at: now.toISOString(),
      })
      .eq("cookie_token_hash", hashOpaqueIdentifier(cookieIdentifier))
      .eq("status", "active")
      .select()
      .maybeSingle();

    if (error || !data) {
      return null;
    }
    return {
      record: mapSessionRow(data as unknown as SessionRow),
      cookieIdentifier: nextCookieIdentifier,
    };
  }
}

export function setSessionCookie(
  reply: FastifyReply,
  cookieIdentifier: string,
  nodeEnv: NodeEnvironment,
): void {
  reply.setCookie(
    SESSION_COOKIE_NAME,
    cookieIdentifier,
    sessionCookieOptions(nodeEnv),
  );
}

export function clearSessionCookie(
  reply: FastifyReply,
  nodeEnv: NodeEnvironment,
): void {
  reply.clearCookie(
    SESSION_COOKIE_NAME,
    {
      path: "/",
      httpOnly: true,
      secure: nodeEnv === "production",
      sameSite: "lax",
    },
  );
}
