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

interface GoogleBooksVolumeItem {
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    description?: string;
    pageCount?: number;
    printType?: string;
    categories?: string[];
    language?: string;
    industryIdentifiers?: Array<{ type?: string; identifier?: string }>;
    imageLinks?: {
      extraLarge?: string;
      large?: string;
      medium?: string;
      small?: string;
      thumbnail?: string;
      smallThumbnail?: string;
    };
  };
  saleInfo?: {
    isEbook?: boolean;
  };
}

/**
 * Selects the best volume from Google Books items strictly matching the queried ISBN
 * (never blindly accepting items[0] if another item matches the exact ISBN or physical format).
 */
export function parseGoogleBooksResponse(
  payload: { items?: GoogleBooksVolumeItem[] },
  queriedIsbn: string,
  isBrazilianQuery: boolean,
  latencyMs: number
): ProviderBookCandidate | null {
  const items = Array.isArray(payload.items) ? payload.items : [];
  if (items.length === 0) return null;

  const equiv = getEquivalentIsbnSet(queriedIsbn);

  const scored = items
    .map((item) => {
      const info = item.volumeInfo ?? {};
      const ids = (info.industryIdentifiers ?? [])
        .map((id) => normalizeIsbnClean(id.identifier ?? ''))
        .filter(Boolean);
      const exactMatch = ids.some((id) => equiv.has(id));
      const isEbook =
        Boolean(item.saleInfo?.isEbook) ||
        detectEbookText(info.printType, info.subtitle, info.title);
      const lang = normalizeLanguagePt(info.language);
      const langMatchesBr = isBrazilianQuery && lang.code === 'pt';
      let score = 0;
      if (exactMatch) score += 100;
      if (!isEbook) score += 30;
      if (langMatchesBr) score += 15;
      if (info.imageLinks?.thumbnail || info.imageLinks?.large) score += 5;
      if (info.description) score += 3;
      return { item, ids, exactMatch, isEbook, lang, score };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  const info = best.item.volumeInfo;
  if (!info?.title?.trim()) return null;

  const isbn13 = best.ids.find((id) => id.length === 13) ?? null;
  const isbn10 = best.ids.find((id) => id.length === 10) ?? null;
  const isbnMismatch = best.ids.length > 0 && !best.exactMatch;

  const title = info.title.trim();
  const subtitle = info.subtitle?.trim() || null;
  const isBoxSet = detectBoxText(title, subtitle, ...(info.categories ?? []));
  const isForeignMismatch =
    isBrazilianQuery && Boolean(best.lang.code) && best.lang.code !== 'pt';

  const rawCoverUrl =
    info.imageLinks?.extraLarge ||
    info.imageLinks?.large ||
    info.imageLinks?.medium ||
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    null;
  const cleanCover = sanitizeCoverUrl(rawCoverUrl);

  const coverCandidates: CoverCandidate[] = cleanCover
    ? [
        {
          url: cleanCover,
          source: 'google_books',
          sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.google_books,
          sizeLabel: info.imageLinks?.large || info.imageLinks?.extraLarge ? 'L' : 'M',
          isExactEditionMatch: best.exactMatch,
          isEbook: best.isEbook,
          isForeignMismatch,
          isBoxMismatch: false,
          validated: false,
        },
      ]
    : [];

  const subjects = (info.categories ?? []).map((c) => c.trim()).filter(Boolean);
  const series = extractSeriesFromTitleOrMetadata(title, subtitle);

  return {
    provider: 'google_books',
    providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.google_books,
    fetchedAt: new Date().toISOString(),
    latencyMs,
    isbn13,
    isbn10,
    matchedIsbnExact: best.exactMatch,
    isbnMismatch,
    title,
    subtitle,
    authors: (info.authors ?? []).map((a) => a.trim()).filter(Boolean),
    translators: [],
    illustrators: [],
    publisher: info.publisher?.trim() || null,
    imprint: null,
    publicationYear: parseYear(info.publishedDate),
    editionNumber: null,
    language: best.lang.label || null,
    languageCode: best.lang.code || null,
    pages: typeof info.pageCount === 'number' && info.pageCount > 0 ? info.pageCount : null,
    format: best.isEbook ? 'ebook' : isBoxSet ? 'box' : 'impresso',
    bindingType: null,
    physicalFormatRaw: info.printType ?? null,
    seriesName: series.seriesName,
    seriesVolume: series.seriesVolume,
    genres: mapSubjectsToGenres(subjects),
    subjects,
    synopsis: info.description?.trim() || null,
    isEbook: best.isEbook,
    isBoxSet,
    coverCandidates,
  };
}

/**
 * Google Books Volumes API adapter.
 * Server-side API key (`GOOGLE_BOOKS_API_KEY`) is injected ONLY on the server and never exposed to the client.
 */
export async function fetchGoogleBooksProvider(
  ctx: AdapterCallContext
): Promise<AdapterCallResult> {
  const start = Date.now();
  const isbnForQuery = ctx.isbn13 ?? ctx.isbn;
  const params = new URLSearchParams({
    q: `isbn:${isbnForQuery}`,
    maxResults: '5',
    printType: 'books',
  });
  if (ctx.apiKey) {
    params.set('key', ctx.apiKey);
  }
  const url = `https://www.googleapis.com/books/v1/volumes?${params.toString()}`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), ctx.timeoutMs);

  try {
    const resp = await ctx.fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (resp.status === 404) {
      return {
        provider: 'google_books',
        status: 'not_found',
        httpStatus: 404,
        latencyMs,
        candidate: null,
      };
    }
    if (resp.status === 429) {
      return {
        provider: 'google_books',
        status: 'rate_limited',
        httpStatus: 429,
        latencyMs,
        candidate: null,
        retryAfterMs: parseRetryAfterHeader(resp),
        error: 'Cota temporária do Google Books atingida (HTTP 429).',
      };
    }
    if (!resp.ok) {
      return {
        provider: 'google_books',
        status: 'service_unavailable',
        httpStatus: resp.status,
        latencyMs,
        candidate: null,
        error: `Google Books retornou HTTP ${resp.status}.`,
      };
    }

    const data = (await resp.json()) as { items?: GoogleBooksVolumeItem[] };
    const candidate = parseGoogleBooksResponse(data, ctx.isbn, ctx.isBrazilian, latencyMs);
    if (!candidate) {
      return {
        provider: 'google_books',
        status: 'not_found',
        httpStatus: 200,
        latencyMs,
        candidate: null,
      };
    }
    if (candidate.isbnMismatch) {
      return {
        provider: 'google_books',
        status: 'rejected_mismatch',
        httpStatus: 200,
        latencyMs,
        candidate,
        error: 'Google Books retornou um volume com ISBN diferente do consultado.',
      };
    }
    return {
      provider: 'google_books',
      status: 'found',
      httpStatus: 200,
      latencyMs,
      candidate,
    };
  } catch (err) {
    const latencyMs = Date.now() - start;
    return {
      provider: 'google_books',
      status: 'service_unavailable',
      latencyMs,
      candidate: null,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? 'Timeout no Google Books.'
          : 'Falha de rede no Google Books.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
