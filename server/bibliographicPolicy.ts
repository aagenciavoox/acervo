import { isIP } from 'node:net';
import { resolveRuntimeConfig } from '../src/lib/bibliographic/orchestrator.js';
import { BibliographicRuntimeConfig, BibliographicProviderId } from '../src/lib/bibliographic/types.js';

const providerIds: BibliographicProviderId[] = [
  'bookinfo','brasilapi_cbl','brasilapi_mercado_editorial','google_books','isbnlab','open_library',
];

export function sanitizePreferences(raw: unknown): BibliographicRuntimeConfig {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? raw as Record<string, unknown> : {};
  const enabled: Partial<Record<BibliographicProviderId, boolean>> = {};
  const flags = source.enabledByProvider && typeof source.enabledByProvider === 'object'
    ? source.enabledByProvider as Record<string, unknown> : {};
  for (const id of providerIds) {
    if (typeof flags[id] === 'boolean') enabled[id] = flags[id] as boolean;
  }
  const order = (value: unknown): BibliographicProviderId[] | undefined =>
    Array.isArray(value) ? value.slice(0, 24).filter((v): v is BibliographicProviderId =>
      typeof v === 'string' && providerIds.includes(v as BibliographicProviderId)) : undefined;
  return resolveRuntimeConfig({
    enabledByProvider: enabled as BibliographicRuntimeConfig['enabledByProvider'],
    priorityOrderBr: order(source.priorityOrderBr),
    priorityOrderIntl: order(source.priorityOrderIntl),
  });
}

export function credentialsAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  const deployed = env.VERCEL === '1' || Boolean(env.VERCEL_ENV);
  // Server credentials must not be usable by arbitrary callers on a public deployment.
  // Set the flag only after enabling owner-controlled deployment access protection.
  return !deployed || env.BIBLIOGRAPHIC_PROTECTED_DEPLOYMENT === 'true';
}

const trustedCovers = new Set([
  'covers.openlibrary.org','books.google.com','books.google.com.br',
  'books.googleusercontent.com','lh3.googleusercontent.com',
  'covers.isbnlab.com','images.isbnlab.com','www.isbnlab.com',
]);

export function allowServerCoverUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        isIP(host.replace(/^\[|\]$/g, '')) || host === 'localhost' ||
        !host.includes('.') || /\.(local|internal|localhost|test|invalid)$/.test(host)) return false;
    const extra = (process.env.BIBLIOGRAPHIC_COVER_HOSTS ?? '')
      .split(',').map(h => h.trim().toLowerCase()).filter(Boolean);
    // Open Library's Covers API redirects to an Internet Archive ZIP member.
    // Permit only its documented image-shaped storage paths, not arbitrary archive URLs.
    const archiveName = /^[lsm]_covers_\d{4,6}\/[lsm]_covers_\d{4,6}_\d{1,4}\.zip$/;
    const coverName = /^\d{7,12}-[SLM]\.(?:jpg|jpeg|png)$/i;
    if (host === 'archive.org') {
      const m = url.pathname.match(/^\/download\/(.+)\/([^/]+)$/);
      return Boolean(m && !url.search && archiveName.test(m[1]) && coverName.test(m[2]));
    }
    if (/^ia\d+\.us\.archive\.org$/.test(host)) {
      const m = (url.searchParams.get('archive') ?? '').match(/^\/\d+\/items\/(.+)$/);
      return url.pathname === '/view_archive.php' && Boolean(m && archiveName.test(m[1])
        && coverName.test(url.searchParams.get('file') ?? '')) &&
        [...url.searchParams.keys()].length === 2 && url.searchParams.has('archive') && url.searchParams.has('file');
    }
    return trustedCovers.has(host) || extra.includes(host);
  } catch { return false; }
}
