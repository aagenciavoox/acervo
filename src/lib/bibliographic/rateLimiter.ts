import {
  BIBLIOGRAPHIC_PROVIDER_LABELS,
  BibliographicProviderId,
  ProviderCallStatus,
  ProviderFamilyId,
  ProviderHealthState,
  ProviderQuotaInfo,
  ProviderStatusSummary,
} from './types.js';

interface ProviderStaticMeta {
  family: ProviderFamilyId;
  description: string;
  requiresCredentials: boolean;
  envVarHint: string;
  requestsPerSecond: number;
  dailyLimit: number | null;
}

export const PROVIDER_STATIC_META: Record<BibliographicProviderId, ProviderStaticMeta> = {
  bookinfo: {
    family: 'bookinfo',
    description:
      'Metadados oficiais de editoras brasileiras (Bookinfo Metadados). Permanece desativada até configurar endpoint/credenciais no servidor e confirmar acesso autorizado.',
    requiresCredentials: true,
    envVarHint: 'BOOKINFO_API_BASE_URL, BOOKINFO_API_TOKEN, BOOKINFO_ACCESS_CONFIRMED=true',
    requestsPerSecond: 2,
    dailyLimit: null,
  },
  brasilapi_cbl: {
    family: 'brasilapi',
    description:
      'BrasilAPI consultando a Câmara Brasileira do Livro (CBL) — fonte prioritária pública para edições brasileiras.',
    requiresCredentials: false,
    envVarHint: 'Pública (sem chave obrigatória)',
    requestsPerSecond: 1,
    dailyLimit: null,
  },
  brasilapi_mercado_editorial: {
    family: 'brasilapi',
    description:
      'BrasilAPI consultando o feed público do Mercado Editorial — fonte complementar para editoras brasileiras.',
    requiresCredentials: false,
    envVarHint: 'Pública (sem chave obrigatória)',
    requestsPerSecond: 1,
    dailyLimit: null,
  },
  google_books: {
    family: 'google_books',
    description:
      'Google Books Volumes API — complementar para capas, sinopses e obras importadas. Suporta chave opcional no servidor para maior cota.',
    requiresCredentials: false,
    envVarHint: 'GOOGLE_BOOKS_API_KEY (opcional no servidor)',
    requestsPerSecond: 2,
    dailyLimit: 1000,
  },
  isbnlab: {
    family: 'isbnlab',
    description:
      'ISBNLab REST API (/api/book/isbn/{isbn}) — complementar com plano gratuito (1 req/s, 1.000/dia) via token no servidor.',
    requiresCredentials: true,
    envVarHint: 'ISBNLAB_API_TOKEN',
    requestsPerSecond: 1,
    dailyLimit: 1000,
  },
  open_library: {
    family: 'open_library',
    description:
      'Open Library (Internet Archive) — tradutores, ilustradores, edição, séries e capas por ID com default=false.',
    requiresCredentials: false,
    envVarHint: 'Pública (sem chave obrigatória)',
    requestsPerSecond: 2,
    dailyLimit: null,
  },
};

interface ProviderRuntimeMetrics {
  dayKey: string;
  usedToday: number;
  lastRequestAt: number;
  backoffUntil: number;
  consecutiveErrors: number;
  totalCalls: number;
  successCalls: number;
  notFoundCalls: number;
  rateLimitedCalls: number;
  errorCalls: number;
  totalLatencyMs: number;
  lastError: string | null;
  lastCheckedAt: string | null;
}

function currentDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Per-provider rate limiter, daily quota tracker, and 429/error backoff circuit breaker.
 */
export class ProviderRateLimiterRegistry {
  private readonly metrics = new Map<BibliographicProviderId, ProviderRuntimeMetrics>();
  private readonly tails = new Map<BibliographicProviderId, Promise<void>>();

  private getOrCreate(provider: BibliographicProviderId): ProviderRuntimeMetrics {
    const today = currentDayKey();
    let m = this.metrics.get(provider);
    if (!m) {
      m = {
        dayKey: today,
        usedToday: 0,
        lastRequestAt: 0,
        backoffUntil: 0,
        consecutiveErrors: 0,
        totalCalls: 0,
        successCalls: 0,
        notFoundCalls: 0,
        rateLimitedCalls: 0,
        errorCalls: 0,
        totalLatencyMs: 0,
        lastError: null,
        lastCheckedAt: null,
      };
      this.metrics.set(provider, m);
    } else if (m.dayKey !== today) {
      m.dayKey = today;
      m.usedToday = 0;
    }
    return m;
  }

  /**
   * Checks whether a provider is currently blocked by daily quota or active 429 backoff.
   */
  canCallNow(provider: BibliographicProviderId): { ok: boolean; reason?: string } {
    const m = this.getOrCreate(provider);
    const meta = PROVIDER_STATIC_META[provider];
    const now = Date.now();
    if (m.backoffUntil > now) {
      const waitSec = Math.ceil((m.backoffUntil - now) / 1000);
      return {
        ok: false,
        reason: `Em cooldown por limite/instabilidade (${waitSec}s restantes).`,
      };
    }
    if (meta.dailyLimit !== null && m.usedToday >= meta.dailyLimit) {
      return {
        ok: false,
        reason: `Cota diária de ${meta.dailyLimit} requisições atingida.`,
      };
    }
    return { ok: true };
  }

  /**
   * Serializes calls per provider to strictly honor `requestsPerSecond` without bursts.
   */
  async acquireSlot(
    provider: BibliographicProviderId,
    sleepImpl: (ms: number) => Promise<void> = (ms) =>
      new Promise((resolve) => globalThis.setTimeout(resolve, ms))
  ): Promise<void> {
    const meta = PROVIDER_STATIC_META[provider];
    const minIntervalMs = Math.ceil(1000 / Math.max(0.5, meta.requestsPerSecond));

    const prevTail = this.tails.get(provider) ?? Promise.resolve();
    let release!: () => void;
    const nextTail = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.tails.set(provider, nextTail);

    await prevTail;
    try {
      const m = this.getOrCreate(provider);
      const elapsed = Date.now() - m.lastRequestAt;
      if (m.lastRequestAt > 0 && elapsed < minIntervalMs) {
        await sleepImpl(minIntervalMs - elapsed);
      }
      m.lastRequestAt = Date.now();
      m.usedToday += 1;
    } finally {
      release();
    }
  }

  recordOutcome(
    provider: BibliographicProviderId,
    status: ProviderCallStatus,
    latencyMs: number,
    options?: { error?: string; retryAfterMs?: number }
  ): void {
    const m = this.getOrCreate(provider);
    if (status === 'disabled' || status === 'unconfigured') return;

    m.totalCalls += 1;
    m.totalLatencyMs += Math.max(0, latencyMs);
    m.lastCheckedAt = new Date().toISOString();

    if (status === 'found' || status === 'rejected_mismatch') {
      m.successCalls += 1;
      m.consecutiveErrors = 0;
      m.lastError = options?.error ?? null;
      m.backoffUntil = 0;
    } else if (status === 'not_found') {
      m.notFoundCalls += 1;
      m.consecutiveErrors = 0;
      m.lastError = null;
    } else if (status === 'rate_limited') {
      m.rateLimitedCalls += 1;
      m.consecutiveErrors += 1;
      m.lastError = options?.error ?? 'Limite de requisições atingido (HTTP 429).';
      const backoffMs = Math.min(
        5 * 60 * 1000,
        options?.retryAfterMs ?? 30_000 * Math.min(4, m.consecutiveErrors)
      );
      m.backoffUntil = Date.now() + backoffMs;
    } else if (status === 'service_unavailable') {
      m.errorCalls += 1;
      m.consecutiveErrors += 1;
      m.lastError = options?.error ?? 'Serviço indisponível.';
      if (m.consecutiveErrors >= 3) {
        m.backoffUntil = Date.now() + 20_000;
      }
    }
  }

  resetBackoff(provider?: BibliographicProviderId): void {
    if (provider) {
      const m = this.metrics.get(provider);
      if (m) {
        m.backoffUntil = 0;
        m.consecutiveErrors = 0;
      }
      return;
    }
    for (const m of this.metrics.values()) {
      m.backoffUntil = 0;
      m.consecutiveErrors = 0;
    }
  }

  buildStatusSummary(
    provider: BibliographicProviderId,
    opts: {
      enabled: boolean;
      credentialsConfigured: boolean;
      accessConfirmed?: boolean;
      priorityBr: number;
      priorityIntl: number;
    }
  ): ProviderStatusSummary {
    const m = this.getOrCreate(provider);
    const meta = PROVIDER_STATIC_META[provider];
    const now = Date.now();

    let health: ProviderHealthState = 'healthy';
    if (!opts.enabled) {
      health = 'disabled';
    } else if (meta.requiresCredentials && !opts.credentialsConfigured) {
      health = 'unconfigured';
    } else if (provider === 'bookinfo' && !opts.accessConfirmed) {
      health = 'disabled';
    } else if (m.backoffUntil > now && m.rateLimitedCalls > 0) {
      health = 'rate_limited';
    } else if (m.consecutiveErrors >= 3) {
      health = 'unavailable';
    } else if (m.consecutiveErrors > 0) {
      health = 'degraded';
    }

    const quota: ProviderQuotaInfo = {
      requestsPerSecond: meta.requestsPerSecond,
      dailyLimit: meta.dailyLimit,
      usedToday: m.usedToday,
      remainingToday:
        meta.dailyLimit !== null ? Math.max(0, meta.dailyLimit - m.usedToday) : null,
      backoffUntil: m.backoffUntil > now ? new Date(m.backoffUntil).toISOString() : null,
    };

    return {
      id: provider,
      family: meta.family,
      name: BIBLIOGRAPHIC_PROVIDER_LABELS[provider],
      description: meta.description,
      enabled: opts.enabled,
      requiresCredentials: meta.requiresCredentials,
      credentialsConfigured: opts.credentialsConfigured,
      accessConfirmed: provider === 'bookinfo' ? Boolean(opts.accessConfirmed) : undefined,
      envVarHint: meta.envVarHint,
      priorityBr: opts.priorityBr,
      priorityIntl: opts.priorityIntl,
      health,
      lastError: m.lastError,
      lastCheckedAt: m.lastCheckedAt,
      totalCalls: m.totalCalls,
      successCalls: m.successCalls,
      notFoundCalls: m.notFoundCalls,
      rateLimitedCalls: m.rateLimitedCalls,
      errorCalls: m.errorCalls,
      avgLatencyMs: m.totalCalls > 0 ? Math.round(m.totalLatencyMs / m.totalCalls) : null,
      quota,
    };
  }
}

export const sharedRateLimiter = new ProviderRateLimiterRegistry();
