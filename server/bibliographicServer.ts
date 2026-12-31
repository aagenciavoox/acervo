import express, { Request, Response, Router } from 'express';
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildProviderStatusList,
  lookupMultiProviderIsbn,
  resolveRuntimeConfig,
  ServerProviderCredentials,
} from '../src/lib/bibliographic/orchestrator';
import {
  BibliographicRuntimeConfig,
  MergedBibliographicRecord,
} from '../src/lib/bibliographic/types';
import { isBookinfoReadyOnServer } from '../src/lib/bibliographic/adapters/bookinfoAdapter';
import { validateCoverCandidate } from '../src/lib/bibliographic/coverValidation';
import {
  detectNonBookProductBarcode,
  parseAndNormalizeIsbn,
} from '../src/lib/bibliographic/isbn';
import { sharedRateLimiter } from '../src/lib/bibliographic/rateLimiter';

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
export function readServerCredentialsFromEnv(): ServerProviderCredentials {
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
let sharedRuntimeConfig: BibliographicRuntimeConfig = resolveRuntimeConfig();
const sharedServerCache = new Map<string, ServerCacheEntry>();

export function handleGetProviders() {
  const credentials = readServerCredentialsFromEnv();
  const providers = buildProviderStatusList({
    runtimeConfig: sharedRuntimeConfig,
    credentials,
    rateLimiter: sharedRateLimiter,
  });
  return {
    status: 200,
    body: {
      serverProxyActive: true,
      secretsPolicy: 'server_env_only' as const,
      runtimeConfig: sharedRuntimeConfig,
      providers,
      cacheEntries: sharedServerCache.size,
    },
  };
}

export function handlePostProvidersConfig(rawBody: unknown) {
  const body = (rawBody ?? {}) as Partial<BibliographicRuntimeConfig> & {
    resetBackoff?: boolean;
    clearCache?: boolean;
  };
  const credentials = readServerCredentialsFromEnv();

  if (body.resetBackoff) {
    sharedRateLimiter.resetBackoff();
  }
  if (body.clearCache) {
    sharedServerCache.clear();
  }

  const next = resolveRuntimeConfig({
    enabledByProvider: {
      ...sharedRuntimeConfig.enabledByProvider,
      ...(body.enabledByProvider ?? {}),
    },
    priorityOrderBr: body.priorityOrderBr ?? sharedRuntimeConfig.priorityOrderBr,
    priorityOrderIntl: body.priorityOrderIntl ?? sharedRuntimeConfig.priorityOrderIntl,
  });

  // Enforce Bookinfo gate strictly on server: cannot be enabled unless server env credentials + confirmation exist
  if (
    next.enabledByProvider.bookinfo &&
    !isBookinfoReadyOnServer({
      baseUrl: credentials.bookinfoApiBaseUrl,
      apiKey: credentials.bookinfoApiToken,
      accessConfirmed: credentials.bookinfoAccessConfirmed,
    })
  ) {
    next.enabledByProvider.bookinfo = false;
  }

  sharedRuntimeConfig = next;
  const providers = buildProviderStatusList({
    runtimeConfig: sharedRuntimeConfig,
    credentials,
    rateLimiter: sharedRateLimiter,
  });

  return {
    status: 200,
    body: {
      ok: true,
      serverProxyActive: true,
      secretsPolicy: 'server_env_only' as const,
      runtimeConfig: sharedRuntimeConfig,
      providers,
      cacheEntries: sharedServerCache.size,
    },
  };
}

export async function handleLookupIsbn(rawIsbn: string, bypassCache = false) {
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

  const cacheKey = parsed.isbn13 ?? parsed.normalized;
  if (!bypassCache) {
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

  const credentials = readServerCredentialsFromEnv();
  const record = await lookupMultiProviderIsbn(parsed.normalized, {
    credentials,
    runtimeConfig: sharedRuntimeConfig,
    rateLimiter: sharedRateLimiter,
  });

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
  if (!url.trim()) {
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
  });
  return {
    status: 200,
    body: checked,
  };
}

export function createBibliographicApiRouter(): Router {
  const router = express.Router();
  router.use(express.json({ limit: '64kb' }));

  router.get('/providers', (_req: Request, res: Response) => {
    const out = handleGetProviders();
    res.status(out.status).json(out.body);
  });

  router.post('/providers/config', (req: Request, res: Response) => {
    const out = handlePostProvidersConfig(req.body);
    res.status(out.status).json(out.body);
  });

  router.get('/lookup/:isbn', async (req: Request, res: Response) => {
    const rawIsbn = String(req.params.isbn ?? '');
    const bypassCache = req.query.bypassCache === '1' || req.query.bypassCache === 'true';
    const out = await handleLookupIsbn(rawIsbn, bypassCache);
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
