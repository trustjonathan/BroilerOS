import type { FastifyReply, FastifyRequest } from "fastify";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  setSessionCookie,
} from "./session.js";
import type {
  AuthSessionRecord,
  SessionRegistry,
} from "./session.js";
import type { NodeEnvironment } from "../config/env.js";
import { encryptCredential } from "./credential-encryption.js";

export interface ProtectedIdentity {
  authUserId: string;
  providerSubject: string;
  sessionId: string;
}

export interface ProviderIdentityVerifier {
  verify(
    accessToken: string,
    expectedSubject: string,
  ): Promise<{ subject: string; expiresAt: number } | null>;
}

export interface ProviderRefreshResult {
  providerSubject: string;
  accessToken: string;
  refreshToken: string;
}

export interface ProviderRefreshCoordinator {
  refresh(
    encryptedRefreshToken: Uint8Array,
    credentialKeyId: string,
  ): Promise<ProviderRefreshResult | null>;
}

export interface ResolveProtectedSessionInput {
  request: FastifyRequest;
  reply: FastifyReply;
  registry: SessionRegistry;
  nodeEnv: NodeEnvironment;
  providerVerifier: ProviderIdentityVerifier;
  refreshCoordinator?: ProviderRefreshCoordinator;
  encryptedRefreshToken?: Uint8Array;
  credentialKeyId?: string;
  credentialEncryptionKeyHex?: string;
  accessToken?: string;
  now?: Date;
}

export type ProtectedSessionResolution =
  | { status: "resolved"; identity: ProtectedIdentity }
  | { status: "missing" | "expired" | "revoked" | "provider-invalid" | "refresh-failed" };

export async function resolveProtectedSession(
  input: ResolveProtectedSessionInput,
): Promise<ProtectedSessionResolution> {
  const cookieIdentifier = input.request.cookies[SESSION_COOKIE_NAME];
  if (!cookieIdentifier) {
    return { status: "missing" };
  }

  const now = input.now ?? new Date();
  const record = await input.registry.findActive(cookieIdentifier, now);
  if (!record) {
    clearSessionCookie(input.reply, input.nodeEnv);
    return { status: "expired" };
  }

  if (!input.accessToken) {
    const credentials =
      await input.registry.getProviderCredentials?.(cookieIdentifier, now);
    if (
      credentials &&
      input.refreshCoordinator &&
      input.credentialEncryptionKeyHex
    ) {
      let refreshed: ProviderRefreshResult | null = null;
      let verified:
        | { subject: string; expiresAt: number }
        | null = null;
      try {
        refreshed = await input.refreshCoordinator.refresh(
          credentials.encryptedRefreshToken,
          credentials.credentialKeyId,
        );
        verified = refreshed
          ? await input.providerVerifier.verify(
              refreshed.accessToken,
              record.providerSubject,
            )
          : null;
      } catch {
        refreshed = null;
        verified = null;
      }
      if (
        refreshed &&
        verified &&
        refreshed.providerSubject === verified.subject &&
        verified.subject === record.providerSubject
      ) {
        try {
          const accessCredential = encryptCredential(
            refreshed.accessToken,
            input.credentialEncryptionKeyHex,
            credentials.credentialKeyId,
          );
          const refreshCredential = encryptCredential(
            refreshed.refreshToken,
            input.credentialEncryptionKeyHex,
            credentials.credentialKeyId,
          );
          const rotated = await input.registry.rotateAfterRefresh(
            cookieIdentifier,
            record.providerSubject,
            accessCredential.ciphertext,
            refreshCredential.ciphertext,
            accessCredential.keyId,
            now,
          );
          if (rotated) {
            setSessionCookie(input.reply, rotated.cookieIdentifier, input.nodeEnv);
            return {
              status: "resolved",
              identity: {
                authUserId: rotated.record.authUserId,
                providerSubject: verified.subject,
                sessionId: rotated.record.id,
              },
            };
          }
        } catch {
          // Fall through to revoke and clear.
        }
      }
    }
    await revokeAndClearSession(input, cookieIdentifier, now);
    return { status: "refresh-failed" };
  }

  let providerValid:
    | { subject: string; expiresAt: number }
    | null = null;
  try {
    providerValid = await input.providerVerifier.verify(
      input.accessToken,
      record.providerSubject,
    );
  } catch {
    providerValid = null;
  }
  if (providerValid) {
    const touched = await input.registry.touch(cookieIdentifier, now);
    if (!touched) {
      clearSessionCookie(input.reply, input.nodeEnv);
      return { status: "revoked" };
    }
    setSessionCookie(input.reply, cookieIdentifier, input.nodeEnv);
    return {
      status: "resolved",
      identity: toProtectedIdentity(touched),
    };
  }

  if (
    input.refreshCoordinator &&
    input.encryptedRefreshToken &&
    input.credentialKeyId
  ) {
    let refreshed: ProviderRefreshResult | null = null;
    let verifiedRefresh:
      | { subject: string; expiresAt: number }
      | null = null;
    try {
      refreshed = await input.refreshCoordinator.refresh(
        input.encryptedRefreshToken,
        input.credentialKeyId,
      );
      verifiedRefresh = refreshed
        ? await input.providerVerifier.verify(
            refreshed.accessToken,
            record.providerSubject,
          )
        : null;
    } catch {
      refreshed = null;
      verifiedRefresh = null;
    }
    if (
      refreshed &&
      verifiedRefresh &&
      refreshed.providerSubject === verifiedRefresh.subject &&
      verifiedRefresh.subject === record.providerSubject
    ) {
      if (!input.credentialEncryptionKeyHex || !input.credentialKeyId) {
        await revokeAndClearSession(input, cookieIdentifier, now);
        return { status: "refresh-failed" };
      }

      let rotated:
        | { record: AuthSessionRecord; cookieIdentifier: string }
        | null = null;
      try {
        const accessCredential = encryptCredential(
          refreshed.accessToken,
          input.credentialEncryptionKeyHex,
          input.credentialKeyId,
        );
        const refreshCredential = encryptCredential(
          refreshed.refreshToken,
          input.credentialEncryptionKeyHex,
          input.credentialKeyId,
        );
        rotated = await input.registry.rotateAfterRefresh(
          cookieIdentifier,
          record.providerSubject,
          accessCredential.ciphertext,
          refreshCredential.ciphertext,
          accessCredential.keyId,
          now,
        );
      } catch {
        rotated = null;
      }
      if (rotated) {
        setSessionCookie(
          input.reply,
          rotated.cookieIdentifier,
          input.nodeEnv,
        );
        return {
          status: "resolved",
          identity: {
            authUserId: rotated.record.authUserId,
            providerSubject: refreshed.providerSubject,
            sessionId: rotated.record.id,
          },
        };
      }
    }
  }

  await revokeAndClearSession(input, cookieIdentifier, now);
  return input.refreshCoordinator
    ? { status: "refresh-failed" }
    : { status: "provider-invalid" };
}

async function revokeAndClearSession(
  input: ResolveProtectedSessionInput,
  cookieIdentifier: string,
  now: Date,
): Promise<void> {
  try {
    await input.registry.revoke(cookieIdentifier, now);
  } finally {
    clearSessionCookie(input.reply, input.nodeEnv);
  }
}

function toProtectedIdentity(record: AuthSessionRecord): ProtectedIdentity {
  return {
    authUserId: record.authUserId,
    providerSubject: record.providerSubject,
    sessionId: record.id,
  };
}
