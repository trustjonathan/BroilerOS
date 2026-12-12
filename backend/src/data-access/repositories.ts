import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createRequestScopedSupabaseClient,
  type RequestScopedSupabaseConfig,
} from "../auth/provider.js";

export interface RequestScopedRepositoryFactory {
  createRepository<T>(
    accessToken: string | null | undefined,
    build: (client: SupabaseClient) => T,
  ): T | null;
}

export function createRequestScopedRepositoryFactory(
  config: RequestScopedSupabaseConfig,
): RequestScopedRepositoryFactory {
  return {
    createRepository(accessToken, build) {
      const client = createRequestScopedSupabaseClient(config, accessToken);
      return client ? build(client) : null;
    },
  };
}
