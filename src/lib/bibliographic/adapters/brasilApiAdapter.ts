import { getEquivalentIsbnSet, isBrazilianIsbn, normalizeIsbnClean } from '../isbn.js';
import { sanitizeCoverUrl } from '../coverValidation.js';
import {
  BIBLIOGRAPHIC_PROVIDER_LABELS,
  BibliographicProviderId,
  CoverCandidate,
  ProviderBookCandidate,
  ProviderCallStatus,
} from '../types.js';

export interface AdapterCallContext {
  isbn: string;
  isbn13: string | null;
  isbn10: string | null;
  isBrazilian: boolean;
  fetchImpl: typeof fetch;
  timeoutMs: number;
  apiKey?: string;
  baseUrl?: string;
  accessConfirmed?: boolean;
}

export interface AdapterCallResult {
  provider: BibliographicProviderId;
  status: ProviderCallStatus;
  httpStatus?: number;
  latencyMs: number;
  candidate: ProviderBookCandidate | null;
  error?: string;
  retryAfterMs?: number;
}

export function normalizeLanguagePt(raw?: string | null): { label: string; code: string } {
  if (!raw) return { label: '', code: '' };
  const lower = raw.trim().toLowerCase().replace(/^\/languages\//, '');
  const map: Record<string, { label: string; code: string }> = {
    pt: { label: 'Português', code: 'pt' },
    'pt-br': { label: 'Português', code: 'pt' },
    'pt-pt': { label: 'Português', code: 'pt' },
    por: { label: 'Português', code: 'pt' },
    portuguese: { label: 'Português', code: 'pt' },
    portugues: { label: 'Português', code: 'pt' },
    'português': { label: 'Português', code: 'pt' },
    en: { label: 'Inglês', code: 'en' },
    'en-us': { label: 'Inglês', code: 'en' },
    'en-gb': { label: 'Inglês', code: 'en' },
    eng: { label: 'Inglês', code: 'en' },
    english: { label: 'Inglês', code: 'en' },
    ingles: { label: 'Inglês', code: 'en' },
    'inglês': { label: 'Inglês', code: 'en' },
    es: { label: 'Espanhol', code: 'es' },
    spa: { label: 'Espanhol', code: 'es' },
    spanish: { label: 'Espanhol', code: 'es' },
    fr: { label: 'Francês', code: 'fr' },
    fre: { label: 'Francês', code: 'fr' },
    fra: { label: 'Francês', code: 'fr' },
    de: { label: 'Alemão', code: 'de' },
    ger: { label: 'Alemão', code: 'de' },
    deu: { label: 'Alemão', code: 'de' },
    it: { label: 'Italiano', code: 'it' },
    ita: { label: 'Italiano', code: 'it' },
    ja: { label: 'Japonês', code: 'ja' },
    jpn: { label: 'Japonês', code: 'ja' },
    ru: { label: 'Russo', code: 'ru' },
    rus: { label: 'Russo', code: 'ru' },
  };
  return map[lower] ?? { label: raw.trim(), code: lower.slice(0, 3) };
}

export function detectBoxText(...parts: Array<string | null | undefined>): boolean {
  const joined = parts.filter(Boolean).join(' ').toLowerCase();
  if (!joined) return false;
  return /\b(box\s*(com|de|trilogia|cole[cç][aã]o|especial|exclusivo|completo|set|edition)?|boxset|box\s*set|estojo|cole[cç][aã]o\s+completa|trilogia\s+completa|\d+\s+volumes?\s*\+\s*box)\b/i.test(
    joined
  );
}

export function detectEbookText(...parts: Array<string | null | undefined>): boolean {
  const joined = parts.filter(Boolean).join(' ').toLowerCase();
  if (!joined) return false;
  return /\b(e-?book|kindle|epub|digital|pdf|mobi|electronic\s+resource|audiobook|audiolivro)\b/i.test(
    joined
  );
}

export function mapSubjectsToGenres(subjects: string[]): string[] {
  const joined = subjects.join(' ').toLowerCase();
  if (!joined) return [];
  const genres: string[] = [];
  const add = (g: string) => {
    if (!genres.includes(g)) genres.push(g);
  };
  if (/manga|mang[aá]|quadrinhos|comics|graphic novel|hq|banda desenhada/.test(joined)) {
    add('Quadrinhos e Mangá');
  }
  if (/science fiction|fic[cç][aã]o cient[ií]fica|distopi|cyberpunk/.test(joined)) {
    add('Ficção Científica');
  }
  if (/fantasy|fantasia/.test(joined)) add('Fantasia');
  if (/horror|terror|suspense|thriller|mystery|mist[eé]rio|detective|crime|policial/.test(joined)) {
    add('Mistério');
  }
  if (/poetry|poesia/.test(joined)) add('Poesia');
  if (/short stories|contos/.test(joined)) add('Contos');
  if (/biography|biografia|memoir|mem[oó]rias/.test(joined)) add('Biografia');
  if (/history|hist[oó]ria|philosophy|filosofia|sociology|sociologia|psychology|psicologia|science|ci[eê]ncia|economics|economia|self-help|autoajuda|essay|ensaio/.test(joined)) {
    add('Não Ficção');
  }
  if (/fiction|romance|novel|literatura/.test(joined)) {
    add('Romance');
  }
  return genres;
}

export function extractSeriesFromTitleOrMetadata(
  title?: string | null,
  subtitle?: string | null,
  rawSeries?: string | null
): { seriesName: string | null; seriesVolume: number | null } {
  const cleanSeries = rawSeries?.trim() || null;
  if (cleanSeries) {
    const volMatch = cleanSeries.match(/(?:vol\.?|volume|livro|book|#)\s*(\d+)/i);
    if (volMatch) {
      return {
        seriesName: cleanSeries.replace(volMatch[0], '').replace(/[-:,;(\s]+$/, '').trim() || cleanSeries,
        seriesVolume: Number(volMatch[1]),
      };
    }
    const trailingVol = cleanSeries.match(/^(.*?)\s+(\d+)$/);
    if (trailingVol && trailingVol[1].length >= 2) {
      return { seriesName: trailingVol[1].trim(), seriesVolume: Number(trailingVol[2]) };
    }
    return { seriesName: cleanSeries, seriesVolume: null };
  }

  const combined = [title, subtitle].filter(Boolean).join(' — ');
  const m = combined.match(/(?:vol\.?|volume|tomo|livro)\s*(\d{1,3})\b/i);
  if (m && title) {
    const inferredName = title
      .replace(/[-:–—(]*\s*(?:vol\.?|volume|tomo|livro)\s*\d{1,3}\)?/i, '')
      .trim();
    return {
      seriesName: inferredName.length >= 2 ? inferredName : null,
      seriesVolume: Number(m[1]),
    };
  }
  return { seriesName: null, seriesVolume: null };
}

export function parseRetryAfterHeader(resp: Response): number | undefined {
  const raw = resp.headers.get('retry-after');
  if (!raw) return undefined;
  const secs = Number(raw);
  if (Number.isFinite(secs) && secs >= 0) return secs * 1000;
  const dateMs = Date.parse(raw);
  if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now());
  return undefined;
}

export function parseYear(raw?: string | number | null): number | null {
  if (typeof raw === 'number' && raw >= 1400 && raw <= 2100) return raw;
  if (typeof raw === 'string') {
    const match = raw.match(/\b(1[4-9]\d{2}|20\d{2}|2100)\b/);
    if (match) return Number(match[1]);
  }
  return null;
}

export function parseBrasilApiResponse(
  data: Record<string, unknown>,
  queriedIsbn: string,
  providerId: 'brasilapi_cbl' | 'brasilapi_mercado_editorial',
  latencyMs: number
): ProviderBookCandidate | null {
  const title = typeof data.title === 'string' ? data.title.trim() : '';
  if (!title) return null;

  const returnedIsbn = typeof data.isbn === 'string' ? normalizeIsbnClean(data.isbn) : '';
  const equiv = getEquivalentIsbnSet(queriedIsbn);
  const matchedIsbnExact = returnedIsbn ? equiv.has(returnedIsbn) : false;
  const isbnMismatch = Boolean(returnedIsbn) && !matchedIsbnExact;

  const rawAuthors = Array.isArray(data.authors)
    ? data.authors.filter((a): a is string => typeof a === 'string' && a.trim().length > 0).map((a) => a.trim())
    : [];

  const subtitle = typeof data.subtitle === 'string' && data.subtitle.trim() ? data.subtitle.trim() : null;
  const publisher = typeof data.publisher === 'string' && data.publisher.trim() ? data.publisher.trim() : null;
  const synopsis = typeof data.synopsis === 'string' && data.synopsis.trim() ? data.synopsis.trim() : null;
  const subjects = Array.isArray(data.subjects)
    ? Array.from(
        new Set(
          data.subjects
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .map((s) => s.trim())
        )
      )
    : [];

  const formatRaw = typeof data.format === 'string' ? data.format.trim().toUpperCase() : '';
  const isEbook = formatRaw === 'DIGITAL' || detectEbookText(formatRaw, subtitle, title);
  const isBoxSet = detectBoxText(title, subtitle, ...subjects);
  const format = isEbook ? 'ebook' : isBoxSet ? 'box' : formatRaw === 'PHYSICAL' ? 'impresso' : 'impresso';

  const pages = typeof data.page_count === 'number' && data.page_count > 0 ? data.page_count : null;
  const publicationYear = parseYear(data.year as string | number | null);

  // BrasilAPI CBL / Mercado Editorial catalogs Brazilian editions
  const langIsBr = isBrazilianIsbn(returnedIsbn || queriedIsbn);
  const language = langIsBr ? 'Português' : null;
  const languageCode = langIsBr ? 'pt' : null;

  const series = extractSeriesFromTitleOrMetadata(title, subtitle);
  const cleanCover = sanitizeCoverUrl(typeof data.cover_url === 'string' ? data.cover_url : null);
  const coverCandidates: CoverCandidate[] = cleanCover
    ? [
        {
          url: cleanCover,
          source: providerId,
          sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[providerId],
          sizeLabel: 'original',
          isExactEditionMatch: matchedIsbnExact,
          isEbook,
          isForeignMismatch: false,
          isBoxMismatch: false,
          validated: false,
        },
      ]
    : [];

  return {
    provider: providerId,
    providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS[providerId],
    fetchedAt: new Date().toISOString(),
    latencyMs,
    isbn13: returnedIsbn.length === 13 ? returnedIsbn : null,
    isbn10: returnedIsbn.length === 10 ? returnedIsbn : null,
    matchedIsbnExact,
    isbnMismatch,
    title,
    subtitle,
    authors: rawAuthors,
    translators: [],
    illustrators: [],
    publisher,
    imprint: null,
    publicationYear,
    editionNumber: null,
    language,
    languageCode,
    pages,
    format,
    bindingType: null,
    physicalFormatRaw: formatRaw || null,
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

/**
 * BrasilAPI ISBN v1 adapter supporting explicit provider targeting:
 * - `cbl` (Câmara Brasileira do Livro)
 * - `mercado-editorial` (Mercado Editorial / Bookinfo public feed)
 */
export async function fetchBrasilApiProvider(
  subProvider: 'cbl' | 'mercado-editorial',
  ctx: AdapterCallContext
): Promise<AdapterCallResult> {
  const providerId: BibliographicProviderId =
    subProvider === 'cbl' ? 'brasilapi_cbl' : 'brasilapi_mercado_editorial';
  const start = Date.now();
  const isbnForUrl = ctx.isbn13 ?? ctx.isbn;
  const url = `https://brasilapi.com.br/api/isbn/v1/${encodeURIComponent(isbnForUrl)}?providers=${subProvider}`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), ctx.timeoutMs);

  try {
    const resp = await ctx.fetchImpl(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (resp.status === 404) {
      return { provider: providerId, status: 'not_found', httpStatus: 404, latencyMs, candidate: null };
    }
    if (resp.status === 429) {
      return {
        provider: providerId,
        status: 'rate_limited',
        httpStatus: 429,
        latencyMs,
        candidate: null,
        retryAfterMs: parseRetryAfterHeader(resp),
        error: 'BrasilAPI atingiu limite temporário (HTTP 429).',
      };
    }
    if (!resp.ok) {
      return {
        provider: providerId,
        status: 'service_unavailable',
        httpStatus: resp.status,
        latencyMs,
        candidate: null,
        error: `BrasilAPI (${subProvider}) retornou HTTP ${resp.status}.`,
      };
    }

    const data = (await resp.json()) as Record<string, unknown>;
    const candidate = parseBrasilApiResponse(data, ctx.isbn, providerId, latencyMs);
    if (!candidate) {
      return { provider: providerId, status: 'not_found', httpStatus: 200, latencyMs, candidate: null };
    }
    if (candidate.isbnMismatch) {
      return {
        provider: providerId,
        status: 'rejected_mismatch',
        httpStatus: 200,
        latencyMs,
        candidate,
        error: 'ISBN retornado não corresponde exatamente ao ISBN consultado.',
      };
    }
    return { provider: providerId, status: 'found', httpStatus: 200, latencyMs, candidate };
  } catch (err) {
    const latencyMs = Date.now() - start;
    return {
      provider: providerId,
      status: 'service_unavailable',
      latencyMs,
      candidate: null,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? `Timeout em BrasilAPI (${subProvider}).`
          : `Falha de rede em BrasilAPI (${subProvider}).`,
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
