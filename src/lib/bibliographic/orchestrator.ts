import { parseAndNormalizeIsbn } from './isbn.js';
import { extractPopulatedFields, mergeProviderCandidates } from './merger.js';
import { ProviderRateLimiterRegistry, sharedRateLimiter } from './rateLimiter.js';
import {
  BIBLIOGRAPHIC_PROVIDER_LABELS,
  BibliographicProviderId,
  BibliographicRuntimeConfig,
  DEFAULT_ENABLED_BY_PROVIDER,
  DEFAULT_PRIORITY_ORDER_BR,
  DEFAULT_PRIORITY_ORDER_INTL,
  MergedBibliographicRecord,
  ProviderBookCandidate,
  ProviderStatusSummary,
  ProviderTrace,
} from './types.js';
import {
  AdapterCallContext,
  AdapterCallResult,
  fetchBrasilApiProvider,
} from './adapters/brasilApiAdapter.js';
import { fetchGoogleBooksProvider } from './adapters/googleBooksAdapter.js';
import { fetchOpenLibraryProvider } from './adapters/openLibraryAdapter.js';
import { fetchIsbnLabProvider } from './adapters/isbnLabAdapter.js';
import {
  fetchBookinfoProvider,
  isBookinfoReadyOnServer,
} from './adapters/bookinfoAdapter.js';

/**
 * Server-side credentials container — populated ONLY on the server from `process.env`.
 * NEVER serialized to the client, NEVER stored in localStorage, NEVER logged.
 */
export interface ServerProviderCredentials {
  googleBooksApiKey?: string;
  isbnLabApiToken?: string;
  bookinfoApiBaseUrl?: string;
  bookinfoApiToken?: string;
  bookinfoAccessConfirmed?: boolean;
}

export interface OrchestratorOptions {
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
  isOnlineImpl?: () => boolean;
  timeoutMs?: number;
  maxRetries?: number;
  retryDelaysMs?: number[];
  credentials?: ServerProviderCredentials;
  runtimeConfig?: Partial<BibliographicRuntimeConfig>;
  rateLimiter?: ProviderRateLimiterRegistry;
  skipCoverValidation?: boolean;
  allowCoverNetworkUrl?: (url: string) => boolean;
  /** When true, queries EVERY enabled+configured provider without early stopping (ideal for real benchmarks). */
  queryAllProviders?: boolean;
}

const ALL_PROVIDERS: BibliographicProviderId[] = [
  'bookinfo',
  'brasilapi_cbl',
  'brasilapi_mercado_editorial',
  'google_books',
  'isbnlab',
  'open_library',
];

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

function defaultIsOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function resolveRuntimeConfig(
  partial?: Partial<BibliographicRuntimeConfig>
): BibliographicRuntimeConfig {
  const dedupeOrder = (
    input: BibliographicProviderId[] | undefined,
    fallback: BibliographicProviderId[]
  ): BibliographicProviderId[] => {
    const valid = (input ?? []).filter((id): id is BibliographicProviderId =>
      ALL_PROVIDERS.includes(id)
    );
    const out = Array.from(new Set([...valid, ...fallback]));
    return out;
  };

  return {
    enabledByProvider: {
      ...DEFAULT_ENABLED_BY_PROVIDER,
      ...(partial?.enabledByProvider ?? {}),
    },
    priorityOrderBr: dedupeOrder(partial?.priorityOrderBr, DEFAULT_PRIORITY_ORDER_BR),
    priorityOrderIntl: dedupeOrder(partial?.priorityOrderIntl, DEFAULT_PRIORITY_ORDER_INTL),
  };
}

function hasHighConfidenceEnrichedCoverage(candidates: ProviderBookCandidate[]): boolean {
  const exact = candidates.filter((c) => c.matchedIsbnExact && !c.isbnMismatch && !c.isEbook);
  // Require at least 2 confirming providers OR a single authoritative source with title + authors + publisher + cover + pages + synopsis
  if (exact.length >= 2) {
    const hasCover = exact.some((c) => c.coverCandidates.length > 0);
    const hasSynopsis = exact.some((c) => Boolean(c.synopsis?.trim()));
    const hasPages = exact.some((c) => Boolean(c.pages && c.pages > 0));
    if (hasCover && hasSynopsis && hasPages) return true;
  }
  return false;
}

async function callSingleAdapterWithRetry(
  provider: BibliographicProviderId,
  ctx: AdapterCallContext,
  opts: {
    rateLimiter: ProviderRateLimiterRegistry;
    maxRetries: number;
    retryDelaysMs: number[];
    sleepImpl: (ms: number) => Promise<void>;
  }
): Promise<{ result: AdapterCallResult; attempts: number }> {
  const check = opts.rateLimiter.canCallNow(provider);
  if (!check.ok) {
    return {
      attempts: 0,
      result: {
        provider,
        status: 'rate_limited',
        latencyMs: 0,
        candidate: null,
        error: check.reason,
      },
    };
  }

  let attempts = 0;
  let lastResult: AdapterCallResult | null = null;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    attempts += 1;
    await opts.rateLimiter.acquireSlot(provider, opts.sleepImpl);

    let res: AdapterCallResult;
    switch (provider) {
      case 'bookinfo':
        res = await fetchBookinfoProvider(ctx);
        break;
      case 'brasilapi_cbl':
        res = await fetchBrasilApiProvider('cbl', ctx);
        break;
      case 'brasilapi_mercado_editorial':
        res = await fetchBrasilApiProvider('mercado-editorial', ctx);
        break;
      case 'google_books':
        res = await fetchGoogleBooksProvider(ctx);
        break;
      case 'isbnlab':
        res = await fetchIsbnLabProvider(ctx);
        break;
      case 'open_library':
        res = await fetchOpenLibraryProvider(ctx);
        break;
    }

    lastResult = res;

    // Never retry permanent outcomes or 429 rate-limits aggressively
    if (
      res.status === 'found' ||
      res.status === 'not_found' ||
      res.status === 'rejected_mismatch' ||
      res.status === 'disabled' ||
      res.status === 'unconfigured' ||
      res.status === 'rate_limited'
    ) {
      opts.rateLimiter.recordOutcome(provider, res.status, res.latencyMs, {
        error: res.error,
        retryAfterMs: res.retryAfterMs,
      });
      return { result: res, attempts };
    }

    // Transient service_unavailable: progressive backoff retry
    if (attempt < opts.maxRetries) {
      const delay =
        opts.retryDelaysMs[attempt] ??
        opts.retryDelaysMs[opts.retryDelaysMs.length - 1] ??
        800;
      await opts.sleepImpl(delay);
    }
  }

  const finalRes = lastResult ?? {
    provider,
    status: 'service_unavailable' as const,
    latencyMs: 0,
    candidate: null,
    error: 'Serviço indisponível.',
  };
  opts.rateLimiter.recordOutcome(provider, finalRes.status, finalRes.latencyMs, {
    error: finalRes.error,
  });
  return { result: finalRes, attempts };
}

/**
 * Multi-API bibliographic orchestrator:
 * - Validates & normalizes ISBN-10/ISBN-13 strictly before querying.
 * - Prioritizes Bookinfo (when configured+confirmed) + BrasilAPI (CBL & Mercado Editorial) for BR ISBNs,
 *   and Google Books + ISBNLab + Open Library complementarily.
 * - Never blindly accepts the first result: cross-checks and merges field-by-field with provenance & conflicts.
 */
export async function lookupMultiProviderIsbn(
  rawIsbn: string,
  options: OrchestratorOptions = {}
): Promise<MergedBibliographicRecord> {
  const isbnInfo = parseAndNormalizeIsbn(rawIsbn);
  const nowIso = new Date().toISOString();

  if (!isbnInfo || !isbnInfo.checksumValid) {
    return {
      isbn: isbnInfo?.normalized ?? rawIsbn.trim(),
      isbn13: isbnInfo?.isbn13 ?? null,
      isbn10: isbnInfo?.isbn10 ?? null,
      isBrazilianIsbn: isbnInfo?.isBrazilian ?? false,
      overallStatus: 'not_found',
      fromCache: false,
      fetchedAt: nowIso,
      title: '',
      authors: [],
      translators: [],
      illustrators: [],
      publisher: '',
      publicationYear: null,
      language: '',
      pages: 0,
      format: 'impresso',
      genres: [],
      subjects: [],
      coverUrl: null,
      fieldProvenance: {},
      conflicts: [],
      coverCandidates: [],
      rejectedCoverCandidates: [],
      providerTraces: [],
      primarySource: null,
      error: isbnInfo
        ? 'Dígito verificador do ISBN inválido. Consulta bloqueada.'
        : 'Código informado não é um ISBN-10 nem ISBN-13 válido.',
    };
  }

  const isOnline = options.isOnlineImpl ?? defaultIsOnline;
  if (!isOnline()) {
    return {
      isbn: isbnInfo.normalized,
      isbn13: isbnInfo.isbn13,
      isbn10: isbnInfo.isbn10,
      isBrazilianIsbn: isbnInfo.isBrazilian,
      overallStatus: 'service_unavailable',
      fromCache: false,
      fetchedAt: nowIso,
      title: '',
      authors: [],
      translators: [],
      illustrators: [],
      publisher: '',
      publicationYear: null,
      language: isbnInfo.isBrazilian ? 'Português' : '',
      pages: 0,
      format: 'impresso',
      genres: [],
      subjects: [],
      coverUrl: null,
      fieldProvenance: {},
      conflicts: [],
      coverCandidates: [],
      rejectedCoverCandidates: [],
      providerTraces: [],
      primarySource: null,
      error: 'Sem conexão com a internet. O exemplar permanece salvo na fila para reprocessar depois.',
    };
  }

  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const sleepImpl = options.sleepImpl ?? defaultSleep;
  const timeoutMs = options.timeoutMs ?? 6500;
  const maxRetries = options.maxRetries ?? 1;
  const retryDelaysMs = options.retryDelaysMs ?? [400, 1200];
  const rateLimiter = options.rateLimiter ?? sharedRateLimiter;
  const creds = options.credentials ?? {};
  const config = resolveRuntimeConfig(options.runtimeConfig);

  const priorityOrder = isbnInfo.isBrazilian
    ? config.priorityOrderBr
    : config.priorityOrderIntl;

  const candidates: ProviderBookCandidate[] = [];
  const traces: ProviderTrace[] = [];

  for (const provider of priorityOrder) {
    // 1. Bookinfo strict gate: disabled unless server endpoint + token + confirmed access AND enabled
    if (provider === 'bookinfo') {
      const ready = isBookinfoReadyOnServer({
        baseUrl: creds.bookinfoApiBaseUrl,
        apiKey: creds.bookinfoApiToken,
        accessConfirmed: creds.bookinfoAccessConfirmed,
      });
      if (!config.enabledByProvider.bookinfo || !ready) {
        traces.push({
          provider,
          providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[provider],
          status: 'disabled',
          latencyMs: 0,
          attempts: 0,
          matchedIsbnExact: false,
          fieldsReturned: [],
          error: !ready
            ? 'Bookinfo aguardando credenciais e confirmação de acesso autorizado no servidor.'
            : 'Provedor desativado nas configurações.',
        });
        continue;
      }
    } else if (!config.enabledByProvider[provider]) {
      traces.push({
        provider,
        providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[provider],
        status: 'disabled',
        latencyMs: 0,
        attempts: 0,
        matchedIsbnExact: false,
        fieldsReturned: [],
        error: 'Provedor desativado nas configurações.',
      });
      continue;
    }

    // 2. ISBNLab requires server token
    if (provider === 'isbnlab' && !creds.isbnLabApiToken?.trim()) {
      traces.push({
        provider,
        providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[provider],
        status: 'unconfigured',
        latencyMs: 0,
        attempts: 0,
        matchedIsbnExact: false,
        fieldsReturned: [],
        error: 'ISBNLAB_API_TOKEN não configurado no servidor.',
      });
      continue;
    }

    // Stop querying extra lower-priority sources only when we already have multi-source verified coverage
    // (unless queryAllProviders is requested for benchmark/comparison).
    if (!options.queryAllProviders && hasHighConfidenceEnrichedCoverage(candidates)) {
      break;
    }

    const ctx: AdapterCallContext = {
      isbn: isbnInfo.normalized,
      isbn13: isbnInfo.isbn13,
      isbn10: isbnInfo.isbn10,
      isBrazilian: isbnInfo.isBrazilian,
      fetchImpl,
      timeoutMs,
      apiKey:
        provider === 'google_books'
          ? creds.googleBooksApiKey
          : provider === 'isbnlab'
            ? creds.isbnLabApiToken
            : provider === 'bookinfo'
              ? creds.bookinfoApiToken
              : undefined,
      baseUrl: provider === 'bookinfo' ? creds.bookinfoApiBaseUrl : undefined,
      accessConfirmed: provider === 'bookinfo' ? creds.bookinfoAccessConfirmed : undefined,
    };

    const { result, attempts } = await callSingleAdapterWithRetry(provider, ctx, {
      rateLimiter,
      maxRetries,
      retryDelaysMs,
      sleepImpl,
    });

    const fieldsReturned = result.candidate ? extractPopulatedFields(result.candidate) : [];
    traces.push({
      provider,
      providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[provider],
      status: result.status,
      httpStatus: result.httpStatus,
      latencyMs: result.latencyMs,
      attempts,
      matchedIsbnExact: Boolean(result.candidate?.matchedIsbnExact),
      fieldsReturned,
      error: result.error,
      retryAfterMs: result.retryAfterMs,
    });

    if (result.candidate && result.status === 'found') {
      candidates.push(result.candidate);
    }
  }

  return mergeProviderCandidates({
    queriedIsbn: isbnInfo.normalized,
    priorityOrder,
    candidates,
    traces,
    coverValidationOptions: {
      fetchImpl,
      isOnlineImpl: isOnline,
      timeoutMs: Math.min(4500, timeoutMs),
      allowNetworkUrl: options.allowCoverNetworkUrl,
    },
    skipCoverValidation: options.skipCoverValidation,
  });
}

export function buildProviderStatusList(params: {
  runtimeConfig?: Partial<BibliographicRuntimeConfig>;
  credentials?: ServerProviderCredentials;
  rateLimiter?: ProviderRateLimiterRegistry;
}): ProviderStatusSummary[] {
  const config = resolveRuntimeConfig(params.runtimeConfig);
  const creds = params.credentials ?? {};
  const limiter = params.rateLimiter ?? sharedRateLimiter;

  return ALL_PROVIDERS.map((provider) => {
    const credentialsConfigured =
      provider === 'bookinfo'
        ? Boolean(creds.bookinfoApiBaseUrl?.trim() && creds.bookinfoApiToken?.trim())
        : provider === 'isbnlab'
          ? Boolean(creds.isbnLabApiToken?.trim())
          : provider === 'google_books'
            ? Boolean(creds.googleBooksApiKey?.trim())
            : true;

    const bookinfoConfirmed =
      provider === 'bookinfo'
        ? isBookinfoReadyOnServer({
            baseUrl: creds.bookinfoApiBaseUrl,
            apiKey: creds.bookinfoApiToken,
            accessConfirmed: creds.bookinfoAccessConfirmed,
          })
        : undefined;

    const effectiveEnabled =
      provider === 'bookinfo'
        ? Boolean(config.enabledByProvider.bookinfo && bookinfoConfirmed)
        : Boolean(config.enabledByProvider[provider]);

    return limiter.buildStatusSummary(provider, {
      enabled: effectiveEnabled,
      credentialsConfigured,
      accessConfirmed: bookinfoConfirmed,
      priorityBr: config.priorityOrderBr.indexOf(provider) + 1,
      priorityIntl: config.priorityOrderIntl.indexOf(provider) + 1,
    });
  });
}
