import { getEquivalentIsbnSet, normalizeIsbnClean } from '../isbn.js';
import { sanitizeCoverUrl } from '../coverValidation.js';
import {
  BIBLIOGRAPHIC_PROVIDER_LABELS,
  CoverCandidate,
  ProviderBookCandidate,
} from '../types.js';
import {
  AdapterCallContext,
  AdapterCallResult,
  detectBoxText,
  detectEbookText,
  extractSeriesFromTitleOrMetadata,
  mapSubjectsToGenres,
  normalizeLanguagePt,
  parseRetryAfterHeader,
  parseYear,
} from './brasilApiAdapter.js';

/**
 * Official ISBNLab REST API (`Book-edition.free` OpenAPI schema verified from
 * https://www.isbnlab.com/api/docs.jsonopenapi):
 * GET https://www.isbnlab.com/api/book/isbn/{isbn}
 * Authorization: Bearer <ISBNLAB_API_TOKEN> (server-side ONLY)
 * Accept: application/json
 * Free plan: 1 req/s, 1,000 calls/day.
 */
interface IsbnLabBookPayload {
  isbn10?: string | null;
  isbn13?: string | null;
  title?: string | null;
  subtitle?: string | null;
  numberOfPages?: number | null;
  description?: string | null;
  publishers?: Array<string | { name?: string }>;
  imprint?: string | { name?: string } | null;
  publishDate?: string | null;
  physicalFormat?: string | null;
  covers?: Array<string | { url?: string; large?: string; medium?: string; small?: string }>;
  authors?: Array<string | { name?: string }>;
  contributors?: Array<string | { name?: string; role?: string }>;
  subjects?: Array<string | { name?: string }>;
  series?: Array<string | { name?: string; position?: string | number }> | string | { name?: string; position?: string | number } | null;
  genres?: Array<string | { name?: string }>;
  categories?: Array<string | { name?: string }>;
  language?: string | { name?: string; code?: string } | null;
  languageCode?: string | null;
}

function extractNames(list?: Array<string | { name?: string }>): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const item of list) {
    const name = typeof item === 'string' ? item.trim() : item?.name?.trim();
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

export function parseIsbnLabResponse(
  data: IsbnLabBookPayload,
  queriedIsbn: string,
  isBrazilianQuery: boolean,
  latencyMs: number
): ProviderBookCandidate | null {
  const title = data.title?.trim() || '';
  if (!title) return null;

  const equiv = getEquivalentIsbnSet(queriedIsbn);
  const isbn13 = data.isbn13 ? normalizeIsbnClean(data.isbn13) : null;
  const isbn10 = data.isbn10 ? normalizeIsbnClean(data.isbn10) : null;
  const returnedIds = [isbn13, isbn10].filter((v): v is string => Boolean(v));
  const matchedIsbnExact =
    returnedIds.length === 0 ? true : returnedIds.some((id) => equiv.has(id));
  const isbnMismatch = returnedIds.length > 0 && !matchedIsbnExact;

  const authors = extractNames(data.authors);
  const translators: string[] = [];
  const illustrators: string[] = [];

  for (const c of data.contributors ?? []) {
    if (typeof c === 'string') continue;
    const name = c.name?.trim();
    if (!name) continue;
    const role = (c.role ?? '').toLowerCase();
    if (/translat|tradu/.test(role)) {
      if (!translators.includes(name)) translators.push(name);
    } else if (/illustrat|ilustra/.test(role)) {
      if (!illustrators.includes(name)) illustrators.push(name);
    }
  }

  const publishers = extractNames(data.publishers);
  const imprint =
    typeof data.imprint === 'string'
      ? data.imprint.trim() || null
      : data.imprint?.name?.trim() || null;

  const langRaw =
    data.languageCode ||
    (typeof data.language === 'string' ? data.language : data.language?.code || data.language?.name) ||
    null;
  const lang = normalizeLanguagePt(langRaw);
  const isForeignMismatch =
    isBrazilianQuery && Boolean(lang.code) && lang.code !== 'pt';

  const subtitle = data.subtitle?.trim() || null;
  const isEbook = detectEbookText(data.physicalFormat, subtitle, title);
  const isBoxSet = detectBoxText(title, subtitle, data.physicalFormat);

  let rawSeriesName: string | null = null;
  let rawSeriesVol: number | null = null;
  const firstSeries = Array.isArray(data.series) ? data.series[0] : data.series;
  if (typeof firstSeries === 'string') {
    rawSeriesName = firstSeries;
  } else if (firstSeries && typeof firstSeries === 'object') {
    rawSeriesName = firstSeries.name?.trim() || null;
    if (firstSeries.position != null) {
      const parsedVol = Number(String(firstSeries.position).replace(/\D/g, ''));
      if (Number.isFinite(parsedVol) && parsedVol > 0) rawSeriesVol = parsedVol;
    }
  }
  const series = extractSeriesFromTitleOrMetadata(title, subtitle, rawSeriesName);

  const subjects = Array.from(
    new Set([...extractNames(data.subjects), ...extractNames(data.categories)])
  );
  const explicitGenres = extractNames(data.genres);
  const genres =
    explicitGenres.length > 0 ? explicitGenres : mapSubjectsToGenres(subjects);

  const coverCandidates: CoverCandidate[] = [];
  for (const cov of data.covers ?? []) {
    const rawUrl =
      typeof cov === 'string' ? cov : cov?.large || cov?.url || cov?.medium || cov?.small || null;
    const clean = sanitizeCoverUrl(rawUrl);
    if (clean) {
      coverCandidates.push({
        url: clean,
        source: 'isbnlab',
        sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.isbnlab,
        sizeLabel: 'L',
        isExactEditionMatch: matchedIsbnExact,
        isEbook,
        isForeignMismatch,
        isBoxMismatch: false,
        validated: false,
      });
    }
  }

  return {
    provider: 'isbnlab',
    providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.isbnlab,
    fetchedAt: new Date().toISOString(),
    latencyMs,
    isbn13,
    isbn10,
    matchedIsbnExact,
    isbnMismatch,
    title,
    subtitle,
    authors,
    translators,
    illustrators,
    publisher: publishers[0] ?? null,
    imprint,
    publicationYear: parseYear(data.publishDate),
    editionNumber: null,
    language: lang.label || null,
    languageCode: lang.code || null,
    pages:
      typeof data.numberOfPages === 'number' && data.numberOfPages > 0
        ? data.numberOfPages
        : null,
    format: isEbook ? 'ebook' : isBoxSet ? 'box' : 'impresso',
    bindingType: null,
    physicalFormatRaw: data.physicalFormat?.trim() || null,
    seriesName: series.seriesName,
    seriesVolume: rawSeriesVol ?? series.seriesVolume,
    genres,
    subjects,
    synopsis: data.description?.trim() || null,
    isEbook,
    isBoxSet,
    coverCandidates,
  };
}

/**
 * ISBNLab REST API adapter.
 * Requires server-side `ISBNLAB_API_TOKEN`; gracefully returns `unconfigured` if not set.
 */
export async function fetchIsbnLabProvider(
  ctx: AdapterCallContext
): Promise<AdapterCallResult> {
  if (!ctx.apiKey?.trim()) {
    return {
      provider: 'isbnlab',
      status: 'unconfigured',
      latencyMs: 0,
      candidate: null,
      error: 'Token ISBNLAB_API_TOKEN não configurado no servidor.',
    };
  }

  const start = Date.now();
  const isbnForUrl = ctx.isbn13 ?? ctx.isbn;
  const url = `https://www.isbnlab.com/api/book/isbn/${encodeURIComponent(isbnForUrl)}`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), ctx.timeoutMs);

  try {
    const resp = await ctx.fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${ctx.apiKey.trim()}`,
      },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (resp.status === 404) {
      return { provider: 'isbnlab', status: 'not_found', httpStatus: 404, latencyMs, candidate: null };
    }
    if (resp.status === 401 || resp.status === 403) {
      return {
        provider: 'isbnlab',
        status: 'unconfigured',
        httpStatus: resp.status,
        latencyMs,
        candidate: null,
        error: `ISBNLab rejeitou autenticação no servidor (HTTP ${resp.status}).`,
      };
    }
    if (resp.status === 429) {
      return {
        provider: 'isbnlab',
        status: 'rate_limited',
        httpStatus: 429,
        latencyMs,
        candidate: null,
        retryAfterMs: parseRetryAfterHeader(resp),
        error: 'Limite diário ou por segundo do ISBNLab atingido (HTTP 429).',
      };
    }
    if (!resp.ok) {
      return {
        provider: 'isbnlab',
        status: 'service_unavailable',
        httpStatus: resp.status,
        latencyMs,
        candidate: null,
        error: `ISBNLab retornou HTTP ${resp.status}.`,
      };
    }

    const data = (await resp.json()) as IsbnLabBookPayload;
    const candidate = parseIsbnLabResponse(data, ctx.isbn, ctx.isBrazilian, latencyMs);
    if (!candidate) {
      return { provider: 'isbnlab', status: 'not_found', httpStatus: 200, latencyMs, candidate: null };
    }
    if (candidate.isbnMismatch) {
      return {
        provider: 'isbnlab',
        status: 'rejected_mismatch',
        httpStatus: 200,
        latencyMs,
        candidate,
        error: 'ISBNLab retornou edição com ISBN divergente.',
      };
    }

    return { provider: 'isbnlab', status: 'found', httpStatus: 200, latencyMs, candidate };
  } catch (err) {
    return {
      provider: 'isbnlab',
      status: 'service_unavailable',
      latencyMs: Date.now() - start,
      candidate: null,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? 'Timeout no ISBNLab.'
          : 'Falha de rede no ISBNLab.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
