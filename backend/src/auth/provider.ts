import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { decryptCredential } from "./credential-encryption.js";

export interface ServerSupabaseConfig {
  url: string;
  publishableKey: string;
}

export function createServerSupabaseClient(
  config: ServerSupabaseConfig,
): SupabaseClient {
  return createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export interface RequestScopedSupabaseConfig {
  url: string;
  publishableKey: string;
}

export function createRequestScopedSupabaseClient(
  config: RequestScopedSupabaseConfig,
  accessToken: string | null | undefined,
): SupabaseClient | null {
  const token = accessToken?.trim();
  if (!token) {
    return null;
  }

  const segments = token.split(".");
  if (
    segments.length !== 3 ||
    segments.some(
      (segment) =>
        segment.length === 0 ||
        !/^[A-Za-z0-9_-]+$/.test(segment),
    )
  ) {
    return null;
  }

  return createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
}

export interface PrivilegedServerSupabaseConfig {
  url: string;
  secretKey: string;
}

export function createPrivilegedServerSupabaseClient(
  config: PrivilegedServerSupabaseConfig,
): SupabaseClient {
  return createClient(config.url, config.secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export interface VerifiedProviderIdentity {
  subject: string;
  expiresAt: number;
}

export class SupabaseProviderIdentityVerifier {
  constructor(
    private readonly client: SupabaseClient,
    private readonly issuer: string,
    private readonly audience: string,
  ) {}

  async verify(
    accessToken: string,
    expectedSubject: string,
  ): Promise<VerifiedProviderIdentity | null> {
    const result = await this.client.auth.getClaims(accessToken);
    if (!result.data) {
      return null;
    }
    const claims = result.data.claims;
    const expiresAt = typeof claims.exp === "number" ? claims.exp : 0;
    const subject = typeof claims.sub === "string" ? claims.sub : "";
    const audienceMatches =
      claims.aud === this.audience ||
      (Array.isArray(claims.aud) && claims.aud.includes(this.audience));

    if (
      expiresAt <= Math.floor(Date.now() / 1000) ||
      claims.iss !== this.issuer ||
      !audienceMatches ||
      subject.length === 0 ||
      subject !== expectedSubject
    ) {
      return null;
    }

    return { subject, expiresAt };
  }
}

export interface RefreshedProviderSession {
  providerSubject: string;
  accessToken: string;
  refreshToken: string;
}

export class SupabaseRefreshCoordinator {
  constructor(
    private readonly client: SupabaseClient,
    private readonly credentialEncryptionKeyHex: string,
  ) {}

  async refresh(
    encryptedRefreshToken: Uint8Array,
    credentialKeyId: string,
  ): Promise<RefreshedProviderSession | null> {
    if (credentialKeyId !== "session-credential-v1") {
      return null;
    }
    let refreshToken: string;
    try {
      refreshToken = decryptCredential(
        encryptedRefreshToken,
        this.credentialEncryptionKeyHex,
      );
    } catch {
      return null;
    }

    const result = await this.client.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (result.error || !result.data.session) {
      return null;
    }

    const session = result.data.session;
    const claims = await this.client.auth.getClaims(session.access_token);
    const subject =
      claims.data && typeof claims.data.claims.sub === "string"
        ? claims.data.claims.sub
        : "";
    if (!subject) {
      return null;
    }

    return {
      providerSubject: subject,
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    };
  }
}
