import express, { Request, Response, Router } from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildProviderStatusList,
  lookupMultiProviderIsbn,
  ServerProviderCredentials,
} from '../src/lib/bibliographic/orchestrator.js';
import {
  BibliographicRuntimeConfig,
  MergedBibliographicRecord,
} from '../src/lib/bibliographic/types.js';
import { isBookinfoReadyOnServer } from '../src/lib/bibliographic/adapters/bookinfoAdapter.js';
import { validateCoverCandidate } from '../src/lib/bibliographic/coverValidation.js';
import {
  detectNonBookProductBarcode,
  parseAndNormalizeIsbn,
} from '../src/lib/bibliographic/isbn.js';
import { sharedRateLimiter, ProviderRateLimiterRegistry } from '../src/lib/bibliographic/rateLimiter.js';
import { allowServerCoverUrl, credentialsAllowed, sanitizePreferences } from './bibliographicPolicy.js';
import { parsePreferenceHeader } from './vercelApiGuard.js';
import { ownerAccessConfigured } from './ownerAccess.js';

// Load server-only env files (.env and .env.local) when running locally.
// On Vercel, process.env is populated securely from Vercel Project Environment Variables.
const rootDir = process.cwd();
for (const envFile of ['.env', '.env.local']) {
  const fullPath = path.join(rootDir, envFile);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath, override: envFile === '.env.local' });
  }
}

/**
 * Reads credentials strictly from server-side `process.env`.
 * Secrets are NEVER returned in HTTP responses, NEVER persisted in frontend storage, and NEVER logged.
 */
export function readServerCredentialsFromEnv(ownerAuthorized = false): ServerProviderCredentials {
  if (!credentialsAllowed(process.env, ownerAuthorized)) return {};
  return {
    googleBooksApiKey: process.env.GOOGLE_BOOKS_API_KEY?.trim() || undefined,
    isbnLabApiToken: process.env.ISBNLAB_API_TOKEN?.trim() || undefined,
    bookinfoApiBaseUrl: process.env.BOOKINFO_API_BASE_URL?.trim() || undefined,
    bookinfoApiToken: process.env.BOOKINFO_API_TOKEN?.trim() || undefined,
    bookinfoAccessConfirmed: process.env.BOOKINFO_ACCESS_CONFIRMED === 'true',
  };
}

interface ServerCacheEntry {
  record: MergedBibliographicRecord;
  expiresAt: number;
}

const SERVER_FOUND_TTL_MS = 24 * 60 * 60 * 1000;
const SERVER_NOT_FOUND_TTL_MS = 60 * 60 * 1000;

// Shared runtime state (persisted in-memory across warm requests on Node/Vercel)
function safeConfig(raw?: unknown, ownerAuthorized = false): BibliographicRuntimeConfig {
  const config = sanitizePreferences(raw);
  const credentials = readServerCredentialsFromEnv(ownerAuthorized);
  if (!isBookinfoReadyOnServer({ baseUrl: credentials.bookinfoApiBaseUrl,
    apiKey: credentials.bookinfoApiToken, accessConfirmed: credentials.bookinfoAccessConfirmed })) {
    config.enabledByProvider.bookinfo = false;
  }
  return config;
}
const MAX_SERVER_CACHE = 500;
const sharedServerCache = new Map<string, ServerCacheEntry>();
const ownerRateLimiter = new ProviderRateLimiterRegistry();

export function handleGetProviders(rawPreferences?: unknown, ownerAuthorized = false) {
  const runtimeConfig = safeConfig(rawPreferences, ownerAuthorized);
  const credentials = readServerCredentialsFromEnv(ownerAuthorized);
  const providers = buildProviderStatusList({
    runtimeConfig,
    credentials,
    rateLimiter: ownerAuthorized ? ownerRateLimiter : sharedRateLimiter,
  });
  return {
    status: 200,
    body: {
      serverProxyActive: true,
      ownerAccessAvailable: ownerAccessConfigured(),
      ownerAccessRequired: process.env.VERCEL_ENV === 'production',
      ownerAuthorized,
      secretsPolicy: 'server_env_only' as const,
      runtimeConfig,
      providers,
      cacheEntries: sharedServerCache.size,
    },
  };
}

export function handlePostProvidersConfig(rawBody: unknown, ownerAuthorized = false) {
  // Only return the caller's preferences; never change other users' settings, global quota or cache.
  const out = handleGetProviders(rawBody, ownerAuthorized);
  return { status: 200, body: { ...out.body, ok: true } };
}

export async function handleLookupIsbn(rawIsbn: string, bypassCache = false, rawPreferences?: unknown, ownerAuthorized = false) {
  const runtimeConfig = safeConfig(rawPreferences, ownerAuthorized);
  const nonBook = detectNonBookProductBarcode(rawIsbn);
  if (nonBook) {
    return {
      status: 400,
      body: {
        error: nonBook.reason,
        code: 'NON_BOOK_EAN',
        barcodeKind: nonBook.barcodeKind,
      },
    };
  }

  const parsed = parseAndNormalizeIsbn(rawIsbn);
  if (!parsed || !parsed.checksumValid) {
    return {
      status: 400,
      body: {
        error: 'ISBN-10 ou ISBN-13 com dígito verificador inválido.',
        code: 'INVALID_ISBN',
      },
    };
  }

  const cacheKey = JSON.stringify([parsed.isbn13 ?? parsed.normalized, runtimeConfig, credentialsAllowed(process.env, ownerAuthorized)]);
  if (!bypassCache || !credentialsAllowed(process.env, ownerAuthorized)) {
    const cached = sharedServerCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        status: 200,
        body: {
          ...cached.record,
          fromCache: true,
        },
      };
    }
  }

  const credentials = readServerCredentialsFromEnv(ownerAuthorized);
  const record = await lookupMultiProviderIsbn(parsed.normalized, {
    credentials,
    runtimeConfig,
    rateLimiter: ownerAuthorized ? ownerRateLimiter : sharedRateLimiter,
    allowCoverNetworkUrl: allowServerCoverUrl,
  });

  if (sharedServerCache.size >= MAX_SERVER_CACHE) {
    for (const [k, v] of sharedServerCache) if (v.expiresAt < Date.now()) sharedServerCache.delete(k);
    if (sharedServerCache.size >= MAX_SERVER_CACHE) { const first = sharedServerCache.keys().next().value; if (first !== undefined) sharedServerCache.delete(first); }
  }

  if (record.overallStatus === 'found') {
    sharedServerCache.set(cacheKey, {
      record,
      expiresAt: Date.now() + SERVER_FOUND_TTL_MS,
    });
  } else if (record.overallStatus === 'not_found') {
    sharedServerCache.set(cacheKey, {
      record,
      expiresAt: Date.now() + SERVER_NOT_FOUND_TTL_MS,
    });
  }

  return {
    status: 200,
    body: record,
  };
}

export async function handleValidateCover(rawUrl: unknown) {
  const url = typeof rawUrl === 'string' ? rawUrl : '';
  if (!url.trim() || url.length > 2048 || !url.startsWith('https://')) {
    return {
      status: 400,
      body: { error: 'URL de capa obrigatória.' },
    };
  }
  const checked = await validateCoverCandidate({
    url,
    source: 'open_library',
    sourceLabel: 'Validação',
    isExactEditionMatch: true,
    isEbook: false,
    isForeignMismatch: false,
    isBoxMismatch: false,
    validated: false,
  }, { allowNetworkUrl: allowServerCoverUrl });
  return {
    status: 200,
    body: checked,
  };
}

export function createBibliographicApiRouter(): Router {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  router.get('/providers', (req: Request, res: Response) => {
    const out = handleGetProviders(parsePreferenceHeader(req));
    res.status(out.status).json(out.body);
  });

  router.post('/providers/config', (req: Request, res: Response) => {
    const out = handlePostProvidersConfig(req.body);
    res.status(out.status).json(out.body);
  });

  router.get('/lookup/:isbn', async (req: Request, res: Response) => {
    const rawIsbn = String(req.params.isbn ?? '');
    const bypassCache = req.query.bypassCache === '1' || req.query.bypassCache === 'true';
    const out = await handleLookupIsbn(rawIsbn, bypassCache, parsePreferenceHeader(req));
    res.status(out.status).json(out.body);
  });

  router.post('/validate-cover', async (req: Request, res: Response) => {
    const out = await handleValidateCover(req.body?.url);
    res.status(out.status).json(out.body);
  });

  return router;
}

export function createBibliographicExpressApp() {
  const app = express();
  app.use(createBibliographicApiRouter());
  return app;
}
