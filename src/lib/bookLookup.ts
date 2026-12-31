import { Author, Book } from '../types/library';
import { SAMPLE_ISBN_CATALOG } from '../data/repository';
import { buildWorkKey, getAuthorNames, normalizeIsbn } from './analytics';
import {
  StoredIsbnCacheEntry,
  getCachedIsbnEntry,
  putCachedIsbnEntry,
} from './localDb';

import {
  BibliographicProviderId,
  CoverCandidate,
  FieldConflict,
  FieldProvenanceMap,
  MergedBibliographicRecord,
} from './bibliographic/types';
import {
  detectNonBookProductBarcode,
  parseAndNormalizeIsbn,
} from './bibliographic/isbn';
import { executeMultiProviderLookup } from './bibliographic/client';

export type LookupSource =
  | 'local'
  | 'bookinfo'
  | 'brasil_api'
  | 'google_books'
  | 'isbnlab'
  | 'open_library'
  | 'cache';
export type IsbnLookupStatus = 'found' | 'not_found' | 'service_unavailable';

export interface BookLookupResult {
  title: string;
  subtitle?: string;
  authorName: string;
  authors?: string[];
  translators?: string[];
  illustrators?: string[];
  isbn: string;
  publisher: string;
  imprint?: string;
  publicationYear: number | null;
  editionNumber?: string;
  pages: number;
  genre: string;
  subgenre?: string;
  genres?: string[];
  subjects?: string[];
  seriesName?: string;
  seriesVolume?: number | null;
  synopsis?: string;
  format?: 'impresso' | 'ebook' | 'audiolivro' | 'box' | 'outro';
  originalLanguage: string;
  coverUrl?: string | null;
  source: LookupSource;
  fieldProvenance?: FieldProvenanceMap;
  conflicts?: FieldConflict[];
  coverCandidates?: CoverCandidate[];
}

export interface IsbnLookupOutcome {
  isbn: string;
  status: IsbnLookupStatus;
  result: BookLookupResult | null;
  fromCache: boolean;
  attempts: number;
  error?: string;
  sourcesTried: string[];
  merged?: MergedBibliographicRecord;
}

export interface LookupExecutionOptions {
  /** Skip cache read (used during manual forced retry). */
  bypassCache?: boolean;
  /** Maximum retries per transient failure (default 2 -> up to 3 total attempts). */
  maxRetries?: number;
  /** Progressive retry backoff delays in ms (default [400, 1200]). */
  retryDelaysMs?: number[];
  /** Timeout per HTTP request in ms (default 6000). */
  timeoutMs?: number;
  /** Custom fetch function (injectable for isolated tests). */
  fetchImpl?: typeof fetch;
  /** Custom sleep function (injectable for deterministic tests). */
  sleepImpl?: (ms: number) => Promise<void>;
  /** Custom online check (injectable for offline interruption tests). */
  isOnlineImpl?: () => boolean;
}

const FOUND_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const NOT_FOUND_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const LANGUAGE_MAP: Record<string, string> = {
  pt: 'Português',
  'pt-br': 'Português',
  por: 'Português',
  en: 'Inglês',
  eng: 'Inglês',
  es: 'Espanhol',
  spa: 'Espanhol',
  fr: 'Francês',
  fre: 'Francês',
  fra: 'Francês',
  de: 'Alemão',
  deu: 'Alemão',
  ger: 'Alemão',
  it: 'Italiano',
  ita: 'Italiano',
  ja: 'Japonês',
  jpn: 'Japonês',
  ko: 'Coreano',
  kor: 'Coreano',
  ru: 'Russo',
  rus: 'Russo',
  zh: 'Mandarim',
  chi: 'Mandarim',
  zho: 'Mandarim',
};

export function mapLanguageToPortuguese(code?: string | null): string {
  if (!code) return 'Português';
  const normalized = code.trim().toLowerCase();
  return LANGUAGE_MAP[normalized] ?? 'Português';
}

export function mapCategoriesToGenre(categories?: string[] | null): string {
  if (!categories || categories.length === 0) return '';
  const joined = categories.join(' ').toLowerCase();
  if (/science fiction|sci-fi|ficção científica|ficcao cientifica/.test(joined)) {
    return 'Ficção Científica';
  }
  if (/fantasy|fantasia/.test(joined)) return 'Fantasia';
  if (/mystery|detective|thriller|crime|mistério|suspense/.test(joined)) return 'Mistério';
  if (/horror|terror|gothic/.test(joined)) return 'Horror';
  if (/poetry|poesia|poems/.test(joined)) return 'Poesia';
  if (/comics|graphic novel|quadrinhos|mangá|manga/.test(joined)) return 'Quadrinhos';
  if (/biograph|memoir|autobiograph|biografia|memórias/.test(joined)) return 'Biografia';
  if (/short stor|contos/.test(joined)) return 'Contos';
  if (
    /history|história|essay|ensaios|philosophy|filosofia|sociology|psychology|science|non-?fiction|não ficção|nao ficcao|self-help|business/.test(
      joined
    )
  ) {
    return 'Não Ficção';
  }
  if (/fiction|romance|novel|literary|ficção/.test(joined)) return 'Romance';
  return '';
}

export function normalizeCoverUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let url = raw.trim();
  if (!url) return null;
  if (url.startsWith('http://')) {
    url = `https://${url.slice(7)}`;
  }
  if (url.includes('books.google.com') || url.includes('books.googleusercontent.com')) {
    url = url.replace('&edge=curl', '').replace('edge=curl&', '').replace('?edge=curl', '');
  }
  return url;
}

export function parseYearFromDateString(raw?: string | number | null): number | null {
  if (raw == null) return null;
  const match = String(raw).match(/\b(1[4-9]\d{2}|20[0-3]\d)\b/);
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

interface GoogleBooksVolumeItem {
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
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
}

export function parseGoogleBooksVolume(
  item: GoogleBooksVolumeItem | null | undefined,
  fallbackIsbn = ''
): BookLookupResult | null {
  const info = item?.volumeInfo;
  if (!info || !info.title?.trim()) return null;

  const ids = info.industryIdentifiers ?? [];
  const isbn13 = ids.find((i) => i.type === 'ISBN_13')?.identifier;
  const isbn10 = ids.find((i) => i.type === 'ISBN_10')?.identifier;
  const cleanIsbn = normalizeIsbn(fallbackIsbn || isbn13 || isbn10 || '');

  const imageLinks = info.imageLinks;
  const rawCover =
    imageLinks?.extraLarge ||
    imageLinks?.large ||
    imageLinks?.medium ||
    imageLinks?.thumbnail ||
    imageLinks?.small ||
    imageLinks?.smallThumbnail ||
    null;

  return {
    title: info.title.trim(),
    subtitle: info.subtitle?.trim() || undefined,
    authorName: info.authors?.filter(Boolean).join(', ') || '',
    isbn: cleanIsbn,
    publisher: info.publisher?.trim() || '',
    publicationYear: parseYearFromDateString(info.publishedDate),
    pages: typeof info.pageCount === 'number' && info.pageCount > 0 ? info.pageCount : 0,
    genre: mapCategoriesToGenre(info.categories),
    originalLanguage: mapLanguageToPortuguese(info.language),
    coverUrl: normalizeCoverUrl(rawCover),
    source: 'google_books',
  };
}

interface OpenLibraryEntry {
  title?: string;
  subtitle?: string;
  authors?: Array<{ name?: string }>;
  publishers?: Array<{ name?: string }>;
  publish_date?: string;
  number_of_pages?: number;
  subjects?: Array<{ name?: string } | string>;
  cover?: { large?: string; medium?: string; small?: string };
}

export function parseOpenLibraryEntry(
  entry: OpenLibraryEntry | null | undefined,
  cleanIsbn: string
): BookLookupResult | null {
  if (!entry || !entry.title?.trim()) return null;
  const subjectNames = (entry.subjects ?? [])
    .map((s) => (typeof s === 'string' ? s : s?.name ?? ''))
    .filter(Boolean);

  const coverUrl =
    normalizeCoverUrl(entry.cover?.large) ||
    normalizeCoverUrl(entry.cover?.medium) ||
    normalizeCoverUrl(entry.cover?.small) ||
    (cleanIsbn.length >= 10
      ? `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg?default=false`
      : null);

  return {
    title: entry.title.trim(),
    subtitle: entry.subtitle?.trim() || undefined,
    authorName:
      (entry.authors ?? [])
        .map((a) => a.name?.trim())
        .filter(Boolean)
        .join(', ') || '',
    isbn: cleanIsbn,
    publisher: entry.publishers?.[0]?.name?.trim() || '',
    publicationYear: parseYearFromDateString(entry.publish_date),
    pages:
      typeof entry.number_of_pages === 'number' && entry.number_of_pages > 0
        ? entry.number_of_pages
        : 0,
    genre: mapCategoriesToGenre(subjectNames),
    originalLanguage: 'Português',
    coverUrl,
    source: 'open_library',
  };
}

interface BrasilApiIsbnResponse {
  isbn?: string;
  title?: string;
  subtitle?: string | null;
  authors?: string[];
  publisher?: string | null;
  year?: number | string | null;
  page_count?: number | null;
  subjects?: string[];
  cover_url?: string | null;
}

export function parseBrasilApiIsbn(
  data: BrasilApiIsbnResponse | null | undefined,
  cleanIsbn: string
): BookLookupResult | null {
  if (!data || !data.title?.trim()) return null;
  return {
    title: data.title.trim(),
    subtitle: data.subtitle?.trim() || undefined,
    authorName: (data.authors ?? []).map((a) => a.trim()).filter(Boolean).join(', '),
    isbn: cleanIsbn,
    publisher: data.publisher?.trim() || '',
    publicationYear: parseYearFromDateString(data.year),
    pages: typeof data.page_count === 'number' && data.page_count > 0 ? data.page_count : 0,
    genre: mapCategoriesToGenre(data.subjects),
    originalLanguage: 'Português',
    coverUrl: normalizeCoverUrl(data.cover_url),
    source: 'brasil_api',
  };
}

interface ProviderFetchResult {
  kind: 'ok' | 'not_found' | 'transient_error';
  data?: unknown;
  httpStatus?: number;
  error?: string;
  attempts: number;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

function defaultIsOnline(): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
}

async function fetchJsonResilient(
  url: string,
  options: LookupExecutionOptions
): Promise<ProviderFetchResult> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const sleepFn = options.sleepImpl ?? defaultSleep;
  const isOnlineFn = options.isOnlineImpl ?? defaultIsOnline;
  const maxRetries = options.maxRetries ?? 2;
  const retryDelays = options.retryDelaysMs ?? [400, 1200];
  const timeoutMs = options.timeoutMs ?? 6000;

  if (!isOnlineFn()) {
    return {
      kind: 'transient_error',
      error: 'Sem conexão com a internet.',
      attempts: 1,
    };
  }

  let attempts = 0;
  let lastError = 'Serviço temporariamente indisponível.';
  let lastStatus: number | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    attempts += 1;
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetchFn(url, { signal: controller.signal });
      lastStatus = resp.status;
      if (resp.ok) {
        const data = await resp.json();
        return { kind: 'ok', data, httpStatus: resp.status, attempts };
      }
      if (resp.status === 404 || resp.status === 400) {
        return { kind: 'not_found', httpStatus: resp.status, attempts };
      }
      // 429 Too Many Requests or 5xx -> transient, retry with progressive backoff
      if (resp.status === 429 || resp.status >= 500) {
        lastError =
          resp.status === 429
            ? 'Limite de consultas atingido (HTTP 429).'
            : `Serviço indisponível (HTTP ${resp.status}).`;
      } else {
        return {
          kind: 'transient_error',
          httpStatus: resp.status,
          error: `Erro HTTP ${resp.status}`,
          attempts,
        };
      }
    } catch (err) {
      if (!isOnlineFn()) {
        return {
          kind: 'transient_error',
          error: 'Conexão interrompida durante a consulta.',
          attempts,
        };
      }
      lastError =
        err instanceof Error && err.name === 'AbortError'
          ? 'Tempo limite excedido na consulta.'
          : 'Falha de rede ao consultar fonte bibliográfica.';
    } finally {
      globalThis.clearTimeout(timer);
    }

    if (attempt < maxRetries) {
      const delay = retryDelays[Math.min(attempt, retryDelays.length - 1)] ?? 800;
      await sleepFn(delay);
    }
  }

  return {
    kind: 'transient_error',
    httpStatus: lastStatus,
    error: lastError,
    attempts,
  };
}

function mergeLookupResults(
  primary: BookLookupResult,
  secondary: BookLookupResult | null
): BookLookupResult {
  if (!secondary) return primary;
  return {
    ...primary,
    title: primary.title || secondary.title,
    subtitle: primary.subtitle || secondary.subtitle,
    authorName: primary.authorName || secondary.authorName,
    publisher: primary.publisher || secondary.publisher,
    publicationYear: primary.publicationYear ?? secondary.publicationYear,
    pages: primary.pages || secondary.pages,
    genre: primary.genre || secondary.genre,
    originalLanguage:
      primary.originalLanguage && primary.originalLanguage !== 'Português'
        ? primary.originalLanguage
        : secondary.originalLanguage || primary.originalLanguage,
    coverUrl: primary.coverUrl || secondary.coverUrl || null,
  };
}

/**
 * Resolves cover URL from alternative sources when primary hit has no verified cover.
 * Checks Open Library search/covers and Google Books volume links without throwing.
 */
export async function resolveAlternativeCoverUrl(
  isbn: string,
  candidates: Array<string | null | undefined>,
  options: LookupExecutionOptions = {}
): Promise<string | null> {
  const uniqueCandidates = Array.from(
    new Set(
      [
        ...candidates.map((c) => normalizeCoverUrl(c)),
        isbn.length >= 10
          ? `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`
          : null,
        isbn.length >= 10
          ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`
          : null,
      ].filter((u): u is string => Boolean(u))
    )
  );

  // Prefer already-known non-OpenLibrary direct cover URLs (e.g., BrasilAPI or Google Books)
  const directNonOl = uniqueCandidates.find((u) => !u.includes('covers.openlibrary.org'));
  if (directNonOl) return directNonOl;

  // For Open Library covers, validate with HEAD when online to avoid 404 broken images
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const isOnlineFn = options.isOnlineImpl ?? defaultIsOnline;
  if (!isOnlineFn() || typeof fetchFn !== 'function') {
    return uniqueCandidates[0] ?? null;
  }

  for (const url of uniqueCandidates) {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), 3000);
    try {
      const resp = await fetchFn(url, { method: 'HEAD', signal: controller.signal });
      if (resp.ok) {
        return url;
      }
    } catch {
      // ignore and try next source
    } finally {
      globalThis.clearTimeout(timer);
    }
  }

  return null;
}

function mapProviderToLookupSource(provider: BibliographicProviderId | null): LookupSource {
  switch (provider) {
    case 'bookinfo':
      return 'bookinfo';
    case 'brasilapi_cbl':
    case 'brasilapi_mercado_editorial':
      return 'brasil_api';
    case 'google_books':
      return 'google_books';
    case 'isbnlab':
      return 'isbnlab';
    case 'open_library':
      return 'open_library';
    default:
      return 'brasil_api';
  }
}

/**
 * Resilient multi-API bibliographic lookup:
 * - Pre-validates ISBN-10/ISBN-13 check digits and rejects non-bibliographic product EANs BEFORE querying APIs.
 * - Uses persistent IndexedDB cache by ISBN.
 * - Delegates to the server-side multi-API proxy (`/api/bibliographic/lookup/:isbn`) when running in browser
 *   so credentials remain strictly on the server, falling back cleanly to public adapters when offline/static.
 * - Merges 18 bibliographic fields individually with field provenance, conflict alternatives, and validated cover candidates.
 */
export async function lookupBookByIsbnDetailed(
  rawIsbn: string,
  options: LookupExecutionOptions = {}
): Promise<IsbnLookupOutcome> {
  const clean = normalizeIsbn(rawIsbn);

  // 0. Reject non-bibliographic EAN/UPC product barcodes and invalid check digits BEFORE any API call
  const nonBook = detectNonBookProductBarcode(clean);
  if (nonBook) {
    return {
      isbn: clean,
      status: 'not_found',
      result: null,
      fromCache: false,
      attempts: 0,
      error: nonBook.reason,
      sourcesTried: [],
    };
  }

  const parsedIsbn = parseAndNormalizeIsbn(clean);
  if (!parsedIsbn || !parsedIsbn.checksumValid) {
    return {
      isbn: clean,
      status: 'not_found',
      result: null,
      fromCache: false,
      attempts: 0,
      error: 'ISBN inválido (dígito verificador incorreto).',
      sourcesTried: [],
    };
  }

  const cacheKey = parsedIsbn.isbn13 ?? parsedIsbn.normalized;

  // 1. Persistent cache (IndexedDB / localStorage / memory)
  if (!options.bypassCache) {
    const cached = (await getCachedIsbnEntry(cacheKey)) ?? (await getCachedIsbnEntry(clean));
    if (cached) {
      return {
        isbn: clean,
        status: cached.status,
        result: cached.result
          ? {
              ...cached.result,
              source: (cached.result.source as LookupSource) || 'cache',
              fieldProvenance: cached.result.fieldProvenance as FieldProvenanceMap | undefined,
              conflicts: cached.result.conflicts as FieldConflict[] | undefined,
              coverCandidates: cached.result.coverCandidates as CoverCandidate[] | undefined,
            }
          : null,
        fromCache: true,
        attempts: 0,
        sourcesTried: cached.sourcesTried,
      };
    }
  }

  // 2. Multi-API resolution via server proxy (in browser) or direct adapters (in tests / static mode)
  const merged = await executeMultiProviderLookup(parsedIsbn.normalized, {
    bypassCache: options.bypassCache,
    preferDirectInTests: Boolean(options.fetchImpl || options.isOnlineImpl),
    fetchImpl: options.fetchImpl,
    sleepImpl: options.sleepImpl,
    isOnlineImpl: options.isOnlineImpl,
    maxRetries: options.maxRetries,
    retryDelaysMs: options.retryDelaysMs,
  });

  const sourcesTried = merged.providerTraces
    .filter((t) => t.status !== 'disabled' && t.status !== 'unconfigured')
    .map((t) => t.provider);
  const totalAttempts = merged.providerTraces.reduce((sum, t) => sum + t.attempts, 0);

  if (merged.overallStatus === 'found' && merged.title) {
    const finalResult: BookLookupResult = {
      title: merged.title,
      subtitle: merged.subtitle,
      authorName: merged.authors.join(', '),
      authors: merged.authors,
      translators: merged.translators,
      illustrators: merged.illustrators,
      isbn: merged.isbn13 ?? merged.isbn,
      publisher: merged.publisher,
      imprint: merged.imprint,
      publicationYear: merged.publicationYear,
      editionNumber: merged.editionNumber,
      pages: merged.pages,
      genre: merged.genres[0] ?? '',
      genres: merged.genres,
      subjects: merged.subjects,
      seriesName: merged.seriesName,
      seriesVolume: merged.seriesVolume,
      synopsis: merged.synopsis,
      format: merged.format,
      originalLanguage: merged.language || (merged.isBrazilianIsbn ? 'Português' : ''),
      coverUrl: merged.coverUrl,
      source: mapProviderToLookupSource(merged.primarySource),
      fieldProvenance: merged.fieldProvenance,
      conflicts: merged.conflicts,
      coverCandidates: merged.coverCandidates,
    };

    const now = Date.now();
    const cacheEntry: StoredIsbnCacheEntry = {
      isbn: cacheKey,
      status: 'found',
      result: {
        ...finalResult,
        fieldProvenance: finalResult.fieldProvenance as Record<
          string,
          { source: string; sourceLabel: string; fetchedAt: string }
        >,
        conflicts: finalResult.conflicts,
        coverCandidates: finalResult.coverCandidates,
      },
      cachedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + FOUND_CACHE_TTL_MS).toISOString(),
      sourcesTried,
    };
    await putCachedIsbnEntry(cacheEntry);

    return {
      isbn: clean,
      status: 'found',
      result: finalResult,
      fromCache: merged.fromCache,
      attempts: merged.fromCache ? 0 : Math.max(1, totalAttempts),
      sourcesTried,
      merged,
    };
  }

  if (merged.overallStatus === 'service_unavailable') {
    return {
      isbn: clean,
      status: 'service_unavailable',
      result: null,
      fromCache: false,
      attempts: totalAttempts,
      error: merged.error || 'Serviços bibliográficos temporariamente indisponíveis.',
      sourcesTried,
      merged,
    };
  }

  const now = Date.now();
  await putCachedIsbnEntry({
    isbn: cacheKey,
    status: 'not_found',
    result: null,
    cachedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + NOT_FOUND_CACHE_TTL_MS).toISOString(),
    sourcesTried,
  });

  return {
    isbn: clean,
    status: 'not_found',
    result: null,
    fromCache: false,
    attempts: totalAttempts,
    error: merged.error,
    sourcesTried,
    merged,
  };
}

export async function lookupBookByIsbn(rawIsbn: string): Promise<BookLookupResult | null> {
  const outcome = await lookupBookByIsbnDetailed(rawIsbn);
  return outcome.result;
}

/**
 * Concurrency-bounded queue for bibliographic ISBN lookups during fast continuous USB scanning.
 * Guarantees at most `maxConcurrency` simultaneous network lookups, deduplicates in-flight ISBNs,
 * and never blocks callers from enqueueing new items.
 */
interface QueuedLookupTask {
  itemId: string;
  isbn: string;
  bypassCache?: boolean;
  onComplete: (itemId: string, outcome: IsbnLookupOutcome) => void;
}

export class IsbnLookupQueue {
  private readonly maxConcurrency: number;
  private readonly lookupFn: (
    isbn: string,
    opts?: LookupExecutionOptions
  ) => Promise<IsbnLookupOutcome>;
  private pending: QueuedLookupTask[] = [];
  private activeCount = 0;
  private maxObservedConcurrency = 0;
  private completedCount = 0;
  private failedCount = 0;
  private inFlightByIsbn = new Map<string, Promise<IsbnLookupOutcome>>();
  private drainResolvers: Array<() => void> = [];

  constructor(options?: {
    maxConcurrency?: number;
    lookupFn?: (isbn: string, opts?: LookupExecutionOptions) => Promise<IsbnLookupOutcome>;
  }) {
    this.maxConcurrency = Math.max(1, options?.maxConcurrency ?? 3);
    this.lookupFn = options?.lookupFn ?? lookupBookByIsbnDetailed;
  }

  enqueue(task: QueuedLookupTask) {
    this.pending.push(task);
    this.pump();
  }

  private pump() {
    while (this.activeCount < this.maxConcurrency && this.pending.length > 0) {
      const task = this.pending.shift()!;
      this.activeCount += 1;
      if (this.activeCount > this.maxObservedConcurrency) {
        this.maxObservedConcurrency = this.activeCount;
      }

      const norm = normalizeIsbn(task.isbn);
      let promise = !task.bypassCache ? this.inFlightByIsbn.get(norm) : undefined;
      if (!promise) {
        promise = this.lookupFn(task.isbn, { bypassCache: task.bypassCache }).finally(() => {
          if (this.inFlightByIsbn.get(norm) === promise) {
            this.inFlightByIsbn.delete(norm);
          }
        });
        if (!task.bypassCache && norm) {
          this.inFlightByIsbn.set(norm, promise);
        }
      }

      promise
        .then((outcome) => {
          this.completedCount += 1;
          if (outcome.status === 'service_unavailable') {
            this.failedCount += 1;
          }
          task.onComplete(task.itemId, outcome);
        })
        .catch((err) => {
          this.completedCount += 1;
          this.failedCount += 1;
          task.onComplete(task.itemId, {
            isbn: norm,
            status: 'service_unavailable',
            result: null,
            fromCache: false,
            attempts: 1,
            error: err instanceof Error ? err.message : 'Erro inesperado na consulta.',
            sourcesTried: [],
          });
        })
        .finally(() => {
          this.activeCount -= 1;
          this.pump();
          if (this.activeCount === 0 && this.pending.length === 0) {
            const resolvers = this.drainResolvers.splice(0, this.drainResolvers.length);
            resolvers.forEach((resolve) => resolve());
          }
        });
    }
  }

  whenIdle(): Promise<void> {
    if (this.activeCount === 0 && this.pending.length === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.drainResolvers.push(resolve);
    });
  }

  getStats() {
    return {
      active: this.activeCount,
      queued: this.pending.length,
      completed: this.completedCount,
      failed: this.failedCount,
      maxObservedConcurrency: this.maxObservedConcurrency,
    };
  }
}

export const sharedIsbnLookupQueue = new IsbnLookupQueue({ maxConcurrency: 3 });

export async function searchBooksByQuery(query: string): Promise<BookLookupResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const res = await fetchJsonResilient(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(trimmed)}&maxResults=6&langRestrict=pt`,
    { maxRetries: 1, retryDelaysMs: [300] }
  );

  let items = (res.kind === 'ok' ? (res.data as { items?: GoogleBooksVolumeItem[] })?.items : null) ?? [];
  if (items.length === 0) {
    const broadRes = await fetchJsonResilient(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(trimmed)}&maxResults=6`,
      { maxRetries: 1, retryDelaysMs: [300] }
    );
    items = (broadRes.kind === 'ok' ? (broadRes.data as { items?: GoogleBooksVolumeItem[] })?.items : null) ?? [];
  }

  return items
    .map((item) => parseGoogleBooksVolume(item))
    .filter((resItem): resItem is BookLookupResult => resItem !== null);
}

export function findExistingDuplicates(
  books: Book[],
  candidate: { isbn?: string; title?: string; authorName?: string },
  authorsById: Map<string, Author>,
  excludeBookId?: string
): Book[] {
  const cleanIsbn = normalizeIsbn(candidate.isbn ?? '');
  const candidateTitle = candidate.title?.trim() ?? '';
  const candidateAuthor = candidate.authorName?.trim() ?? '';
  const candidateWorkKey =
    candidateTitle.length >= 2 ? buildWorkKey(candidateTitle, candidateAuthor) : '';

  return books.filter((book) => {
    if (excludeBookId && book.id === excludeBookId) return false;
    const bookIsbn = normalizeIsbn(book.isbn ?? '');
    if (cleanIsbn.length >= 10 && bookIsbn && bookIsbn === cleanIsbn) {
      return true;
    }
    if (candidateWorkKey) {
      const bookAuthor = getAuthorNames(book, authorsById);
      if (book.workKey === candidateWorkKey) return true;
      if (candidateTitle && !candidateAuthor) {
        if (buildWorkKey(book.title, '') === buildWorkKey(candidateTitle, '')) {
          return true;
        }
      } else if (
        buildWorkKey(book.title, bookAuthor) === candidateWorkKey
      ) {
        return true;
      }
    }
    return false;
  });
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 420,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível processar esta imagem.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
