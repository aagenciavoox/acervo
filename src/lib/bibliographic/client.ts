import {
  buildProviderStatusList,
  lookupMultiProviderIsbn,
  resolveRuntimeConfig,
} from './orchestrator';
import {
  BibliographicRuntimeConfig,
  MergedBibliographicRecord,
  ProviderStatusSummary,
} from './types';
import { sharedRateLimiter } from './rateLimiter';

const RUNTIME_CONFIG_STORAGE_KEY = 'acervo_bibliographic_runtime_config_v1';

export interface ProvidersApiResponse {
  serverProxyActive: boolean;
  secretsPolicy: 'server_env_only';
  runtimeConfig: BibliographicRuntimeConfig;
  providers: ProviderStatusSummary[];
  cacheEntries: number;
}

export function loadLocalBibliographicConfig(): BibliographicRuntimeConfig {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return resolveRuntimeConfig();
    }
    const raw = window.localStorage.getItem(RUNTIME_CONFIG_STORAGE_KEY);
    if (!raw) return resolveRuntimeConfig();
    const parsed = JSON.parse(raw) as Partial<BibliographicRuntimeConfig>;
    // Never allow client-side config alone to turn Bookinfo on without server confirmation
    if (parsed.enabledByProvider) {
      parsed.enabledByProvider.bookinfo = false;
    }
    return resolveRuntimeConfig(parsed);
  } catch {
    return resolveRuntimeConfig();
  }
}

export function saveLocalBibliographicConfig(config: BibliographicRuntimeConfig): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(RUNTIME_CONFIG_STORAGE_KEY, JSON.stringify(config));
    }
  } catch {
    // Non-fatal
  }
}

function canUseRelativeServerApi(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.fetch === 'function' &&
    (window.location?.protocol === 'http:' || window.location?.protocol === 'https:')
  );
}

/**
 * Fetches live provider health, server credential presence (NEVER secrets), quotas, and priority order.
 */
export async function fetchBibliographicProviderStatus(): Promise<ProvidersApiResponse> {
  const localConfig = loadLocalBibliographicConfig();

  if (canUseRelativeServerApi()) {
    try {
      const resp = await window.fetch('/api/bibliographic/providers', {
        headers: { Accept: 'application/json' },
      });
      if (resp.ok) {
        const data = (await resp.json()) as ProvidersApiResponse;
        if (data.runtimeConfig) {
          saveLocalBibliographicConfig(data.runtimeConfig);
        }
        return data;
      }
    } catch {
      // Fallback to local public-provider diagnostics when server middleware isn't running
    }
  }

  return {
    serverProxyActive: false,
    secretsPolicy: 'server_env_only',
    runtimeConfig: localConfig,
    providers: buildProviderStatusList({
      runtimeConfig: localConfig,
      credentials: {},
      rateLimiter: sharedRateLimiter,
    }),
    cacheEntries: 0,
  };
}

/**
 * Updates non-secret provider preferences (enabled toggles & priority order) on server and locally.
 */
export async function updateBibliographicProviderConfig(
  patch: Partial<BibliographicRuntimeConfig> & {
    resetBackoff?: boolean;
    clearCache?: boolean;
  }
): Promise<ProvidersApiResponse> {
  const merged = resolveRuntimeConfig({
    ...loadLocalBibliographicConfig(),
    ...patch,
    enabledByProvider: {
      ...loadLocalBibliographicConfig().enabledByProvider,
      ...(patch.enabledByProvider ?? {}),
    },
  });

  if (patch.resetBackoff) {
    sharedRateLimiter.resetBackoff();
  }

  if (canUseRelativeServerApi()) {
    try {
      const resp = await window.fetch('/api/bibliographic/providers/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(patch),
      });
      if (resp.ok) {
        const data = (await resp.json()) as ProvidersApiResponse;
        if (data.runtimeConfig) {
          saveLocalBibliographicConfig(data.runtimeConfig);
        }
        return {
          ...data,
          serverProxyActive: true,
          secretsPolicy: 'server_env_only',
        };
      }
    } catch {
      // Fallback to local persistence
    }
  }

  // Enforce Bookinfo disabled when server proxy is unavailable
  merged.enabledByProvider.bookinfo = false;
  saveLocalBibliographicConfig(merged);

  return {
    serverProxyActive: false,
    secretsPolicy: 'server_env_only',
    runtimeConfig: merged,
    providers: buildProviderStatusList({
      runtimeConfig: merged,
      credentials: {},
      rateLimiter: sharedRateLimiter,
    }),
    cacheEntries: 0,
  };
}

/**
 * Executes a multi-API ISBN lookup preferring the server-side proxy (so server-only credentials
 * like GOOGLE_BOOKS_API_KEY, ISBNLAB_API_TOKEN, and authorized Bookinfo are used securely),
 * falling back cleanly to browser-side public adapters when offline/static.
 */
export async function executeMultiProviderLookup(
  isbn: string,
  options?: {
    bypassCache?: boolean;
    preferDirectInTests?: boolean;
    fetchImpl?: typeof fetch;
    sleepImpl?: (ms: number) => Promise<void>;
    isOnlineImpl?: () => boolean;
    maxRetries?: number;
    retryDelaysMs?: number[];
  }
): Promise<MergedBibliographicRecord> {
  // When running in browser with server proxy and no custom test fetch injected, use /api/bibliographic/lookup/:isbn
  if (!options?.preferDirectInTests && !options?.fetchImpl && canUseRelativeServerApi()) {
    try {
      const qs = options?.bypassCache ? '?bypassCache=1' : '';
      const resp = await window.fetch(
        `/api/bibliographic/lookup/${encodeURIComponent(isbn)}${qs}`,
        { headers: { Accept: 'application/json' } }
      );
      if (resp.ok) {
        return (await resp.json()) as MergedBibliographicRecord;
      }
    } catch {
      // Fallback to direct public adapters if server middleware is unreachable
    }
  }

  return lookupMultiProviderIsbn(isbn, {
    fetchImpl: options?.fetchImpl,
    sleepImpl: options?.sleepImpl,
    isOnlineImpl: options?.isOnlineImpl,
    maxRetries: options?.maxRetries,
    retryDelaysMs: options?.retryDelaysMs,
    runtimeConfig: loadLocalBibliographicConfig(),
    rateLimiter: sharedRateLimiter,
  });
}
