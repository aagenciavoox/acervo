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

interface OpenLibraryEditionPayload {
  title?: string;
  subtitle?: string;
  isbn_13?: string[];
  isbn_10?: string[];
  publishers?: string[];
  publish_date?: string;
  number_of_pages?: number;
  edition_name?: string;
  physical_format?: string;
  series?: string[];
  subjects?: string[];
  description?: string | { value?: string };
  languages?: Array<{ key?: string }>;
  covers?: number[];
  authors?: Array<{ key?: string }>;
  contributors?: Array<{ role?: string; name?: string }>;
  by_statement?: string;
  works?: Array<{ key?: string }>;
}

interface OpenLibraryWorkPayload {
  description?: string | { value?: string };
  subjects?: string[];
  authors?: Array<{ author?: { key?: string } }>;
}

function extractDescription(desc?: string | { value?: string }): string | null {
  if (!desc) return null;
  if (typeof desc === 'string') return desc.trim() || null;
  if (typeof desc === 'object' && typeof desc.value === 'string') return desc.value.trim() || null;
  return null;
}

function inferBindingType(
  raw?: string | null
): 'brochura' | 'capa_dura' | 'espiral' | 'especial' | 'outro' | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (/hardcover|capa dura|hardback|cartonado/.test(lower)) return 'capa_dura';
  if (/paperback|brochura|softcover|trade paperback|mass market/.test(lower)) return 'brochura';
  if (/spiral|espiral/.test(lower)) return 'espiral';
  return null;
}

/**
 * Parses Open Library Edition JSON + optional Work/Author enrichment.
 * Always prioritizes Open Library `covers` IDs with `?default=false` over ISBN-based cover URLs.
 */
export function parseOpenLibraryEdition(
  edition: OpenLibraryEditionPayload,
  queriedIsbn: string,
  isBrazilianQuery: boolean,
  latencyMs: number,
  extra?: {
    resolvedAuthors?: string[];
    work?: OpenLibraryWorkPayload | null;
  }
): ProviderBookCandidate | null {
  const title = edition.title?.trim() || '';
  if (!title) return null;

  const equiv = getEquivalentIsbnSet(queriedIsbn);
  const allReturnedIsbns = [
    ...(edition.isbn_13 ?? []),
    ...(edition.isbn_10 ?? []),
  ]
    .map((id) => normalizeIsbnClean(id))
    .filter(Boolean);

  const matchedIsbnExact =
    allReturnedIsbns.length === 0 ? true : allReturnedIsbns.some((id) => equiv.has(id));
  const isbnMismatch = allReturnedIsbns.length > 0 && !matchedIsbnExact;

  const isbn13 = allReturnedIsbns.find((id) => id.length === 13) ?? null;
  const isbn10 = allReturnedIsbns.find((id) => id.length === 10) ?? null;

  // Separate contributors into translators and illustrators
  const translators: string[] = [];
  const illustrators: string[] = [];
  const extraAuthors: string[] = [];
  for (const c of edition.contributors ?? []) {
    const name = c.name?.trim();
    if (!name) continue;
    const role = (c.role ?? '').toLowerCase();
    if (/translat|tradu/.test(role)) {
      if (!translators.includes(name)) translators.push(name);
    } else if (/illustrat|ilustra|cover art|desenh/.test(role)) {
      if (!illustrators.includes(name)) illustrators.push(name);
    } else if (/author|autor/.test(role)) {
      if (!extraAuthors.includes(name)) extraAuthors.push(name);
    }
  }

  const authors = Array.from(
    new Set([...(extra?.resolvedAuthors ?? []), ...extraAuthors].filter(Boolean))
  );

  const langRaw = edition.languages?.[0]?.key ?? null;
  const lang = normalizeLanguagePt(langRaw);
  const isForeignMismatch =
    isBrazilianQuery && Boolean(lang.code) && lang.code !== 'pt';

  const subtitle = edition.subtitle?.trim() || null;
  const isEbook = detectEbookText(edition.physical_format, edition.edition_name, subtitle);
  const isBoxSet = detectBoxText(title, subtitle, edition.physical_format);

  // Open Library Covers API: ALWAYS use default=false and prioritize cover ID when available!
  const coverCandidates: CoverCandidate[] = [];
  const validCoverIds = (edition.covers ?? []).filter((id) => typeof id === 'number' && id > 0);
  for (const coverId of validCoverIds.slice(0, 2)) {
    const url = sanitizeCoverUrl(`https://covers.openlibrary.org/b/id/${coverId}-L.jpg?default=false`);
    if (url) {
      coverCandidates.push({
        url,
        source: 'open_library',
        sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.open_library,
        coverId,
        sizeLabel: 'L',
        isExactEditionMatch: matchedIsbnExact,
        isEbook,
        isForeignMismatch,
        isBoxMismatch: false,
        validated: false,
      });
    }
  }

  // Fallback to ISBN cover URL with default=false only if no cover ID was provided
  if (coverCandidates.length === 0) {
    const isbnCover = sanitizeCoverUrl(
      `https://covers.openlibrary.org/b/isbn/${isbn13 ?? queriedIsbn}-L.jpg?default=false`
    );
    if (isbnCover) {
      coverCandidates.push({
        url: isbnCover,
        source: 'open_library',
        sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.open_library,
        sizeLabel: 'L',
        isExactEditionMatch: matchedIsbnExact,
        isEbook,
        isForeignMismatch,
        isBoxMismatch: false,
        validated: false,
      });
    }
  }

  const subjects = Array.from(
    new Set(
      [...(edition.subjects ?? []), ...(extra?.work?.subjects ?? [])]
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim())
    )
  ).slice(0, 12);

  const synopsis =
    extractDescription(edition.description) ?? extractDescription(extra?.work?.description);

  const series = extractSeriesFromTitleOrMetadata(
    title,
    subtitle,
    edition.series?.[0] ?? null
  );

  return {
    provider: 'open_library',
    providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.open_library,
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
    publisher: edition.publishers?.[0]?.trim() || null,
    imprint: null,
    publicationYear: parseYear(edition.publish_date),
    editionNumber: edition.edition_name?.trim() || null,
    language: lang.label || null,
    languageCode: lang.code || null,
    pages:
      typeof edition.number_of_pages === 'number' && edition.number_of_pages > 0
        ? edition.number_of_pages
        : null,
    format: isEbook ? 'ebook' : isBoxSet ? 'box' : 'impresso',
    bindingType: inferBindingType(edition.physical_format),
    physicalFormatRaw: edition.physical_format?.trim() || null,
    seriesName: series.seriesName,
    seriesVolume: series.seriesVolume,
    genres: mapSubjectsToGenres(subjects),
    subjects,
    synopsis,
    isEbook,
    isBoxSet,
    coverCandidates,
  };
}

async function fetchJsonQuiet<T>(
  fetchImpl: typeof fetch,
  url: string,
  timeoutMs: number
): Promise<T | null> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'AcervoBiblioteca/1.0' },
      signal: controller.signal,
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Open Library ISBN Edition API adapter:
 * - Queries `https://openlibrary.org/isbn/{isbn}.json`
 * - Enriches author names & work synopsis/subjects when missing on the edition node
 * - Prioritizes cover ID (`covers[0]`) with `?default=false`
 */
export async function fetchOpenLibraryProvider(
  ctx: AdapterCallContext
): Promise<AdapterCallResult> {
  const start = Date.now();
  const isbnForUrl = ctx.isbn13 ?? ctx.isbn;
  const url = `https://openlibrary.org/isbn/${encodeURIComponent(isbnForUrl)}.json`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), ctx.timeoutMs);

  try {
    const resp = await ctx.fetchImpl(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'AcervoBiblioteca/1.0' },
      signal: controller.signal,
    });

    if (resp.status === 404) {
      return {
        provider: 'open_library',
        status: 'not_found',
        httpStatus: 404,
        latencyMs: Date.now() - start,
        candidate: null,
      };
    }
    if (resp.status === 429) {
      return {
        provider: 'open_library',
        status: 'rate_limited',
        httpStatus: 429,
        latencyMs: Date.now() - start,
        candidate: null,
        retryAfterMs: parseRetryAfterHeader(resp),
        error: 'Open Library atingiu limite temporário (HTTP 429).',
      };
    }
    if (!resp.ok) {
      return {
        provider: 'open_library',
        status: 'service_unavailable',
        httpStatus: resp.status,
        latencyMs: Date.now() - start,
        candidate: null,
        error: `Open Library retornou HTTP ${resp.status}.`,
      };
    }

    const edition = (await resp.json()) as OpenLibraryEditionPayload;
    globalThis.clearTimeout(timer);

    // Fetch linked Work (for synopsis/subjects/authors) and Author names in parallel with tight timeout
    const workKey = edition.works?.[0]?.key;
    const workPromise = workKey
      ? fetchJsonQuiet<OpenLibraryWorkPayload>(
          ctx.fetchImpl,
          `https://openlibrary.org${workKey}.json`,
          Math.min(2500, ctx.timeoutMs)
        )
      : Promise.resolve(null);

    const directAuthorKeys = (edition.authors ?? [])
      .map((a) => a.key)
      .filter((k): k is string => Boolean(k));

    const work = await workPromise;
    const workAuthorKeys = (work?.authors ?? [])
      .map((a) => a.author?.key)
      .filter((k): k is string => Boolean(k));

    const authorKeysToFetch = Array.from(
      new Set([...directAuthorKeys, ...workAuthorKeys])
    ).slice(0, 3);

    const resolvedAuthors: string[] = [];
    if (authorKeysToFetch.length > 0) {
      const authorPayloads = await Promise.all(
        authorKeysToFetch.map((key) =>
          fetchJsonQuiet<{ name?: string }>(
            ctx.fetchImpl,
            `https://openlibrary.org${key}.json`,
            Math.min(2000, ctx.timeoutMs)
          )
        )
      );
      for (const ap of authorPayloads) {
        if (ap?.name?.trim()) resolvedAuthors.push(ap.name.trim());
      }
    }

    const latencyMs = Date.now() - start;
    const candidate = parseOpenLibraryEdition(edition, ctx.isbn, ctx.isBrazilian, latencyMs, {
      resolvedAuthors,
      work,
    });
    if (!candidate) {
      return {
        provider: 'open_library',
        status: 'not_found',
        httpStatus: 200,
        latencyMs,
        candidate: null,
      };
    }
    if (candidate.isbnMismatch) {
      return {
        provider: 'open_library',
        status: 'rejected_mismatch',
        httpStatus: 200,
        latencyMs,
        candidate,
        error: 'Open Library retornou edição com ISBN divergente.',
      };
    }

    return {
      provider: 'open_library',
      status: 'found',
      httpStatus: 200,
      latencyMs,
      candidate,
    };
  } catch (err) {
    return {
      provider: 'open_library',
      status: 'service_unavailable',
      latencyMs: Date.now() - start,
      candidate: null,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? 'Timeout na Open Library.'
          : 'Falha de rede na Open Library.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
