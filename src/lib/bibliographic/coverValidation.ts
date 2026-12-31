import { CoverCandidate } from './types.js';

export interface CoverValidationOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  isOnlineImpl?: () => boolean;
  allowNetworkUrl?: (url: string) => boolean;
}

/** Minimum byte length to rule out 1x1 GIF/PNG placeholders (43–807 bytes). */
const MIN_VALID_IMAGE_BYTES = 1200;

/** Known placeholder URL patterns across bibliographic APIs. */
const KNOWN_PLACEHOLDER_PATTERNS = [
  /no_cover_thumb/i,
  /nophoto/i,
  /placeholder/i,
  /image_not_available/i,
  /default_cover/i,
  /book_cover_missing/i,
  /\/no-cover\./i,
];

/**
 * Normalizes a cover URL safely (upgrades http -> https, removes Google edge=curl,
 * ensures Open Library cover URLs ALWAYS carry `default=false`).
 */
export function sanitizeCoverUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:image/')) return trimmed;

  if (trimmed.startsWith('http://')) {
    trimmed = `https://${trimmed.slice('http://'.length)}`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;

    // Clean Google Books curl effect and request zoom=1 if zoom=5 tiny thumbnail
    if (parsed.hostname.includes('books.google')) {
      parsed.searchParams.delete('edge');
      if (parsed.searchParams.get('zoom') === '5') {
        parsed.searchParams.set('zoom', '1');
      }
    }

    // Open Library Covers API MUST include default=false so missing covers return 404 instead of a 1x1 blank GIF
    if (parsed.hostname === 'covers.openlibrary.org') {
      parsed.searchParams.set('default', 'false');
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

export function looksLikePlaceholderCoverUrl(url: string): boolean {
  return KNOWN_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(url));
}

/**
 * Lightweight, policy-compliant cover validation:
 * - Never bulk-downloads images; checks existence, image MIME type, and non-placeholder size via HEAD
 *   (falling back to a tiny Range header probe only if HEAD is rejected with 405).
 * - Rejects known placeholder URLs, non-image content types, and tiny 1x1/blank responses.
 */
export async function validateCoverCandidate(
  candidate: CoverCandidate,
  options: CoverValidationOptions = {}
): Promise<CoverCandidate> {
  const cleanUrl = sanitizeCoverUrl(candidate.url);
  if (!cleanUrl) {
    return {
      ...candidate,
      validated: true,
      validationStatus: 'rejected',
      rejectedReason: 'URL de capa inválida ou insegura.',
    };
  }

  if (cleanUrl.startsWith('data:image/')) {
    return {
      ...candidate,
      url: cleanUrl,
      validated: true,
      validationStatus: 'valid',
      contentType: 'image/data-url',
    };
  }

  if (looksLikePlaceholderCoverUrl(cleanUrl)) {
    return {
      ...candidate,
      url: cleanUrl,
      validated: true,
      validationStatus: 'rejected',
      rejectedReason: 'URL identificada como imagem placeholder.',
    };
  }

  const isOnline = options.isOnlineImpl
    ? options.isOnlineImpl()
    : typeof navigator === 'undefined'
      ? true
      : navigator.onLine !== false;
  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  if (!isOnline || typeof fetchFn !== 'function') {
    return {
      ...candidate,
      url: cleanUrl,
      validated: false,
      validationStatus: 'unverified',
    };
  }

  if (options.allowNetworkUrl && !options.allowNetworkUrl(cleanUrl)) {
    return { ...candidate, url: cleanUrl, validated: false, validationStatus: 'unverified',
      rejectedReason: 'Domínio não autorizado para validação pelo servidor; confira a capa manualmente.' };
  }

  const timeoutMs = options.timeoutMs ?? 4500;
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const guardedFetch = async (method: 'HEAD' | 'GET'): Promise<Response> => {
      let target = cleanUrl;
      for (let hop = 0; hop <= 3; hop++) {
        if (options.allowNetworkUrl && !options.allowNetworkUrl(target)) throw new Error('Domínio não autorizado');
        const response = await fetchFn(target, {
          method,
          ...(method === 'GET' ? { headers: { Range: 'bytes=0-1023' } } : {}),
          redirect: options.allowNetworkUrl ? 'manual' : 'follow',
          signal: controller.signal,
        });
        if (options.allowNetworkUrl && response.status >= 300 && response.status < 400) {
          const location = response.headers.get('location');
          await response.body?.cancel().catch(() => {});
          if (!location) throw new Error('Redirecionamento inválido');
          target = new URL(location, target).toString();
          continue;
        }
        // Only use headers. Do not consume the body when a host ignores Range.
        if (method === 'GET') await response.body?.cancel().catch(() => {});
        return response;
      }
      throw new Error('Redirecionamentos excessivos');
    };
    let resp = await guardedFetch('HEAD');
    if (resp.status === 405 || resp.status === 403) resp = await guardedFetch('GET');

    if (!resp.ok) {
      return {
        ...candidate,
        url: cleanUrl,
        validated: true,
        validationStatus: 'rejected',
        rejectedReason: `Capa indisponível (HTTP ${resp.status}).`,
      };
    }

    const finalUrl = resp.url || cleanUrl;
    if (looksLikePlaceholderCoverUrl(finalUrl)) {
      return {
        ...candidate,
        url: cleanUrl,
        validated: true,
        validationStatus: 'rejected',
        rejectedReason: 'Redirecionou para imagem placeholder.',
      };
    }

    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    if (contentType && !contentType.startsWith('image/')) {
      return {
        ...candidate,
        url: cleanUrl,
        validated: true,
        validationStatus: 'rejected',
        contentType,
        rejectedReason: `Tipo de conteúdo não é imagem (${contentType}).`,
      };
    }

    // Check Content-Length or Content-Range total size to catch 1x1 transparent GIFs / blank stubs
    let totalBytes: number | undefined;
    const contentRange = resp.headers.get('content-range');
    if (contentRange) {
      const match = contentRange.match(/\/(\d+)$/);
      if (match) totalBytes = Number(match[1]);
    }
    if (totalBytes === undefined) {
      const lenHeader = resp.headers.get('content-length');
      if (lenHeader) {
        const parsedLen = Number(lenHeader);
        if (Number.isFinite(parsedLen)) totalBytes = parsedLen;
      }
    }

    if (totalBytes !== undefined && totalBytes > 0 && totalBytes < MIN_VALID_IMAGE_BYTES) {
      return {
        ...candidate,
        url: cleanUrl,
        validated: true,
        validationStatus: 'rejected',
        contentType,
        contentLength: totalBytes,
        rejectedReason: `Imagem muito pequena (${totalBytes} B) — provável placeholder.`,
      };
    }

    // Known Google Books "image not available" gray placeholder is typically ~15567 bytes with image/png
    // or redirects to /books/content without real art; flag very small PNGs (< 2 KB)
    if (
      cleanUrl.includes('books.google') &&
      contentType.includes('image/gif') &&
      totalBytes !== undefined &&
      totalBytes < 2500
    ) {
      return {
        ...candidate,
        url: cleanUrl,
        validated: true,
        validationStatus: 'rejected',
        contentType,
        contentLength: totalBytes,
        rejectedReason: 'Placeholder conhecido do Google Books detectado.',
      };
    }

    return {
      ...candidate,
      url: cleanUrl,
      validated: true,
      validationStatus: 'valid',
      contentType: contentType || 'image/jpeg',
      contentLength: totalBytes,
    };
  } catch (err) {
    return {
      ...candidate,
      url: cleanUrl,
      validated: false,
      validationStatus: 'unverified',
      rejectedReason:
        err instanceof Error && err.name === 'AbortError'
          ? 'Tempo esgotado ao validar capa.'
          : 'Não foi possível validar a imagem da capa.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Validates candidate covers in priority order without bulk-downloading.
 * Stops early once we have enough validated options (max 4 validated covers per ISBN)
 * while respecting anti-mismatch rules (ebook/foreign/box/edition mismatch are flagged and never auto-selected).
 */
export async function validateCoverCandidates(
  candidates: CoverCandidate[],
  options: CoverValidationOptions = {}
): Promise<{ valid: CoverCandidate[]; rejected: CoverCandidate[] }> {
  const seenUrls = new Set<string>();
  const deduped: CoverCandidate[] = [];
  for (const cand of candidates) {
    const clean = sanitizeCoverUrl(cand.url);
    if (!clean || seenUrls.has(clean)) continue;
    seenUrls.add(clean);
    deduped.push({ ...cand, url: clean });
  }

  const valid: CoverCandidate[] = [];
  const rejected: CoverCandidate[] = [];

  for (const cand of deduped) {
    // Never auto-validate or auto-accept ebook, foreign-edition mismatch, box mismatch, or non-exact ISBN covers
    if (cand.isEbook) {
      rejected.push({
        ...cand,
        validated: true,
        validationStatus: 'rejected',
        rejectedReason: 'Capa de edição digital (ebook) não associada automaticamente.',
      });
      continue;
    }
    if (cand.isForeignMismatch) {
      rejected.push({
        ...cand,
        validated: true,
        validationStatus: 'rejected',
        rejectedReason: 'Capa de edição estrangeira incompatível com o ISBN consultado.',
      });
      continue;
    }
    if (cand.isBoxMismatch) {
      rejected.push({
        ...cand,
        validated: true,
        validationStatus: 'rejected',
        rejectedReason: 'Capa de box/coleção divergente da edição consultada.',
      });
      continue;
    }
    if (!cand.isExactEditionMatch) {
      rejected.push({
        ...cand,
        validated: true,
        validationStatus: 'rejected',
        rejectedReason: 'Capa pertence a outra edição (ISBN não corresponde exatamente).',
      });
      continue;
    }

    if (valid.length >= 4) {
      valid.push({ ...cand, validated: false, validationStatus: 'unverified' });
      continue;
    }

    const checked = await validateCoverCandidate(cand, options);
    if (checked.validationStatus === 'rejected') {
      rejected.push(checked);
    } else {
      valid.push(checked);
    }
  }

  return { valid, rejected };
}
