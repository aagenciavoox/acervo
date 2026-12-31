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
 * Bookinfo Metadados adapter.
 *
 * IMPORTANT SECURITY & COMPLIANCE RULE:
 * - Strictly DISABLED until ALL THREE server-side requirements are configured by the owner:
 *   1. `BOOKINFO_API_BASE_URL` (the official endpoint URL supplied in the user's Bookinfo contract — NEVER invented or hardcoded)
 *   2. `BOOKINFO_API_TOKEN` (server-side credential — NEVER exposed to frontend, logs, or public code)
 *   3. `BOOKINFO_ACCESS_CONFIRMED=true` (explicit confirmation of authorized Bookinfo API access)
 */
export function isBookinfoReadyOnServer(config: {
  baseUrl?: string;
  apiKey?: string;
  accessConfirmed?: boolean;
}): boolean {
  return Boolean(
    config.accessConfirmed === true &&
      config.baseUrl?.trim() &&
      config.baseUrl.trim().startsWith('https://') &&
      config.apiKey?.trim()
  );
}

interface BookinfoFlexiblePayload {
  isbn?: string;
  isbn13?: string;
  isbn10?: string;
  titulo?: string;
  title?: string;
  subtitulo?: string;
  subtitle?: string;
  contribuicoes?: Array<{ nome?: string; tipo_de_contribuicao?: string; papel?: string }>;
  autores?: Array<string | { nome?: string; name?: string }>;
  authors?: string[];
  editora?: string | { nome_fantasia?: string; razao_social?: string; nome?: string };
  publisher?: string;
  selo?: string | { nome?: string };
  imprint?: string;
  ano_edicao?: string | number;
  data_publicacao?: string;
  year?: string | number;
  edicao?: string | number;
  idioma?: string;
  language?: string;
  paginas?: number | string;
  numero_paginas?: number | string;
  page_count?: number;
  formato?: string;
  acabamento?: string;
  colecao?: string;
  serie?: string;
  volume?: string | number;
  sinopse?: string;
  synopsis?: string;
  assuntos?: string[];
  bisac?: Array<string | { descricao?: string }>;
  imagens?: { imagem_primeira_capa?: { grande?: string; media?: string; pequena?: string } };
  capa?: string;
  cover_url?: string;
}

export function parseBookinfoPayload(
  raw: Record<string, unknown>,
  queriedIsbn: string,
  isBrazilianQuery: boolean,
  latencyMs: number
): ProviderBookCandidate | null {
  // Handle common envelope shapes (`books[0]`, `data`, or flat object) without assuming undocumented paths
  const unwrapped = (
    Array.isArray(raw.books) && raw.books[0]
      ? raw.books[0]
      : raw.data && typeof raw.data === 'object'
        ? raw.data
        : raw
  ) as BookinfoFlexiblePayload;

  const title = (unwrapped.titulo || unwrapped.title || '').trim();
  if (!title) return null;

  const equiv = getEquivalentIsbnSet(queriedIsbn);
  const returnedIds = [unwrapped.isbn13, unwrapped.isbn, unwrapped.isbn10]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => normalizeIsbnClean(v));
  const matchedIsbnExact =
    returnedIds.length === 0 ? true : returnedIds.some((id) => equiv.has(id));
  const isbnMismatch = returnedIds.length > 0 && !matchedIsbnExact;

  const authors: string[] = [];
  const translators: string[] = [];
  const illustrators: string[] = [];

  for (const contrib of unwrapped.contribuicoes ?? []) {
    const name = contrib.nome?.trim();
    if (!name) continue;
    const role = (contrib.tipo_de_contribuicao || contrib.papel || '').toLowerCase();
    if (/tradu|translat/.test(role)) {
      if (!translators.includes(name)) translators.push(name);
    } else if (/ilustra|illustrat/.test(role)) {
      if (!illustrators.includes(name)) illustrators.push(name);
    } else {
      if (!authors.includes(name)) authors.push(name);
    }
  }
  for (const a of unwrapped.autores ?? unwrapped.authors ?? []) {
    const name = typeof a === 'string' ? a.trim() : (a.nome || a.name || '').trim();
    if (name && !authors.includes(name)) authors.push(name);
  }

  const publisher =
    typeof unwrapped.editora === 'string'
      ? unwrapped.editora.trim() || null
      : unwrapped.editora?.nome_fantasia?.trim() ||
        unwrapped.editora?.nome?.trim() ||
        unwrapped.editora?.razao_social?.trim() ||
        unwrapped.publisher?.trim() ||
        null;

  const imprint =
    typeof unwrapped.selo === 'string'
      ? unwrapped.selo.trim() || null
      : unwrapped.selo?.nome?.trim() || unwrapped.imprint?.trim() || null;

  const subtitle = (unwrapped.subtitulo || unwrapped.subtitle || '').trim() || null;
  const lang = normalizeLanguagePt(unwrapped.idioma || unwrapped.language || (isBrazilianQuery ? 'pt' : null));
  const isForeignMismatch =
    isBrazilianQuery && Boolean(lang.code) && lang.code !== 'pt';

  const isEbook = detectEbookText(unwrapped.formato, unwrapped.acabamento, subtitle, title);
  const isBoxSet = detectBoxText(title, subtitle, unwrapped.formato, unwrapped.acabamento);

  const pagesRaw = unwrapped.paginas ?? unwrapped.numero_paginas ?? unwrapped.page_count;
  const pages = pagesRaw != null && Number(pagesRaw) > 0 ? Number(pagesRaw) : null;

  const subjects: string[] = [];
  for (const s of unwrapped.assuntos ?? []) {
    if (typeof s === 'string' && s.trim() && !subjects.includes(s.trim())) subjects.push(s.trim());
  }
  for (const b of unwrapped.bisac ?? []) {
    const label = typeof b === 'string' ? b.trim() : b?.descricao?.trim();
    if (label && !subjects.includes(label)) subjects.push(label);
  }

  const rawCover =
    unwrapped.imagens?.imagem_primeira_capa?.grande ||
    unwrapped.imagens?.imagem_primeira_capa?.media ||
    unwrapped.capa ||
    unwrapped.cover_url ||
    null;
  const cleanCover = sanitizeCoverUrl(rawCover);
  const coverCandidates: CoverCandidate[] = cleanCover
    ? [
        {
          url: cleanCover,
          source: 'bookinfo',
          sourceLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.bookinfo,
          sizeLabel: 'L',
          isExactEditionMatch: matchedIsbnExact,
          isEbook,
          isForeignMismatch,
          isBoxMismatch: false,
          validated: false,
        },
      ]
    : [];

  const series = extractSeriesFromTitleOrMetadata(
    title,
    subtitle,
    unwrapped.colecao || unwrapped.serie || null
  );
  const explicitVol =
    unwrapped.volume != null && Number(unwrapped.volume) > 0 ? Number(unwrapped.volume) : null;

  return {
    provider: 'bookinfo',
    providerLabel: BIBLIOGRAPHIC_PROVIDER_LABELS.bookinfo,
    fetchedAt: new Date().toISOString(),
    latencyMs,
    isbn13: returnedIds.find((id) => id.length === 13) ?? null,
    isbn10: returnedIds.find((id) => id.length === 10) ?? null,
    matchedIsbnExact,
    isbnMismatch,
    title,
    subtitle,
    authors,
    translators,
    illustrators,
    publisher,
    imprint,
    publicationYear: parseYear(unwrapped.ano_edicao ?? unwrapped.data_publicacao ?? unwrapped.year),
    editionNumber: unwrapped.edicao != null ? String(unwrapped.edicao).trim() : null,
    language: lang.label || null,
    languageCode: lang.code || null,
    pages,
    format: isEbook ? 'ebook' : isBoxSet ? 'box' : 'impresso',
    bindingType: null,
    physicalFormatRaw: unwrapped.acabamento || unwrapped.formato || null,
    seriesName: series.seriesName,
    seriesVolume: explicitVol ?? series.seriesVolume,
    genres: mapSubjectsToGenres(subjects),
    subjects,
    synopsis: (unwrapped.sinopse || unwrapped.synopsis || '').trim() || null,
    isEbook,
    isBoxSet,
    coverCandidates,
  };
}

/**
 * Bookinfo Metadados adapter — strictly inert until server credentials, official configured endpoint,
 * and authorized access confirmation are explicitly provided.
 */
export async function fetchBookinfoProvider(
  ctx: AdapterCallContext
): Promise<AdapterCallResult> {
  if (!isBookinfoReadyOnServer(ctx)) {
    return {
      provider: 'bookinfo',
      status: 'disabled',
      latencyMs: 0,
      candidate: null,
      error:
        'Bookinfo desativada até configurar BOOKINFO_API_BASE_URL, BOOKINFO_API_TOKEN e BOOKINFO_ACCESS_CONFIRMED=true no servidor.',
    };
  }

  const start = Date.now();
  const isbnForQuery = ctx.isbn13 ?? ctx.isbn;
  const template = ctx.baseUrl!.trim();
  const url = template.includes('{isbn}')
    ? template.replace('{isbn}', encodeURIComponent(isbnForQuery))
    : `${template.replace(/\/+$/, '')}?isbn=${encodeURIComponent(isbnForQuery)}`;

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), ctx.timeoutMs);

  try {
    const resp = await ctx.fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${ctx.apiKey!.trim()}`,
      },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - start;

    if (resp.status === 404) {
      return { provider: 'bookinfo', status: 'not_found', httpStatus: 404, latencyMs, candidate: null };
    }
    if (resp.status === 401 || resp.status === 403) {
      return {
        provider: 'bookinfo',
        status: 'unconfigured',
        httpStatus: resp.status,
        latencyMs,
        candidate: null,
        error: `Bookinfo rejeitou credenciais autorizadas (HTTP ${resp.status}).`,
      };
    }
    if (resp.status === 429) {
      return {
        provider: 'bookinfo',
        status: 'rate_limited',
        httpStatus: 429,
        latencyMs,
        candidate: null,
        retryAfterMs: parseRetryAfterHeader(resp),
        error: 'Bookinfo atingiu limite temporário (HTTP 429).',
      };
    }
    if (!resp.ok) {
      return {
        provider: 'bookinfo',
        status: 'service_unavailable',
        httpStatus: resp.status,
        latencyMs,
        candidate: null,
        error: `Bookinfo retornou HTTP ${resp.status}.`,
      };
    }

    const data = (await resp.json()) as Record<string, unknown>;
    const candidate = parseBookinfoPayload(data, ctx.isbn, ctx.isBrazilian, latencyMs);
    if (!candidate) {
      return { provider: 'bookinfo', status: 'not_found', httpStatus: 200, latencyMs, candidate: null };
    }
    if (candidate.isbnMismatch) {
      return {
        provider: 'bookinfo',
        status: 'rejected_mismatch',
        httpStatus: 200,
        latencyMs,
        candidate,
        error: 'Bookinfo retornou ISBN diferente do consultado.',
      };
    }
    return { provider: 'bookinfo', status: 'found', httpStatus: 200, latencyMs, candidate };
  } catch (err) {
    return {
      provider: 'bookinfo',
      status: 'service_unavailable',
      latencyMs: Date.now() - start,
      candidate: null,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? 'Timeout na Bookinfo.'
          : 'Falha de rede na Bookinfo.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
