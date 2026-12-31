import { LibraryState } from '../types/library';

export const ACERVO_DB_NAME = 'acervo_local_db_v1';
export const ACERVO_DB_VERSION = 1;
const STORE_STATE = 'library_state';
const STORE_COVERS = 'covers';
const STORE_ISBN_CACHE = 'isbn_cache';
const PRIMARY_STATE_KEY = 'primary';
const ISBN_CACHE_LS_KEY = 'acervo_isbn_cache_v1';

export interface StoredIsbnCacheEntry {
  isbn: string;
  status: 'found' | 'not_found';
  result: {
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
    source: string;
    fieldProvenance?: Record<string, { source: string; sourceLabel: string; fetchedAt: string }>;
    conflicts?: unknown[];
    coverCandidates?: unknown[];
  } | null;
  cachedAt: string;
  expiresAt: string;
  sourcesTried: string[];
}

export interface StorageDiagnostics {
  backend: 'IndexedDB + localStorage' | 'IndexedDB' | 'localStorage' | 'Memória (fallback)';
  indexedDbAvailable: boolean;
  stateBytes: number;
  coversCount: number;
  coversBytes: number;
  isbnCacheCount: number;
  isbnCacheBytes: number;
  localStorageUsedBytes: number;
  browserUsageBytes: number | null;
  browserQuotaBytes: number | null;
  estimated5000Bytes: number;
  lastWriteStatus: 'ok' | 'degraded' | 'error';
  lastWriteError: string | null;
}

// In-memory fallbacks for non-browser / restricted environments
const memoryIsbnCache = new Map<string, StoredIsbnCacheEntry>();
const memoryCovers = new Map<string, string>();
let memoryPrimaryState: LibraryState | null = null;
let lastWriteStatus: 'ok' | 'degraded' | 'error' = 'ok';
let lastWriteError: string | null = null;

export function isIndexedDbAvailable(): boolean {
  return typeof globalThis !== 'undefined' && typeof globalThis.indexedDB !== 'undefined';
}

export function utf8ByteLength(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).byteLength;
  }
  return text.length * 2;
}

export function formatBytesBR(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : value >= 100 ? 0 : 1).replace('.', ',')} ${units[idx]}`;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    Boolean(e.message && /quota|storage full|space/i.test(e.message))
  );
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = globalThis.indexedDB.open(ACERVO_DB_NAME, ACERVO_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
        if (!db.objectStoreNames.contains(STORE_COVERS)) {
          db.createObjectStore(STORE_COVERS);
        }
        if (!db.objectStoreNames.contains(STORE_ISBN_CACHE)) {
          db.createObjectStore(STORE_ISBN_CACHE, { keyPath: 'isbn' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(
  storeName: string,
  value: T,
  key?: IDBValidKey
): Promise<{ ok: boolean; error?: string; quotaExceeded?: boolean }> {
  const db = await openDb();
  if (!db) return { ok: false, error: 'IndexedDB indisponível neste navegador.' };
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      if (key !== undefined) {
        store.put(value, key);
      } else {
        store.put(value);
      }
      tx.oncomplete = () => resolve({ ok: true });
      tx.onerror = () => {
        const quotaExceeded = isQuotaExceededError(tx.error);
        resolve({
          ok: false,
          quotaExceeded,
          error: quotaExceeded
            ? 'Espaço de armazenamento local esgotado. Exporte um backup JSON e libere espaço no navegador.'
            : tx.error?.message || 'Falha ao gravar no IndexedDB.',
        });
      };
      tx.onabort = () => {
        const quotaExceeded = isQuotaExceededError(tx.error);
        resolve({
          ok: false,
          quotaExceeded,
          error: quotaExceeded
            ? 'Espaço de armazenamento local esgotado. Exporte um backup JSON e libere espaço no navegador.'
            : 'Gravação interrompida no armazenamento local.',
        });
      };
    } catch (err) {
      const quotaExceeded = isQuotaExceededError(err);
      resolve({
        ok: false,
        quotaExceeded,
        error: quotaExceeded
          ? 'Espaço de armazenamento local esgotado.'
          : err instanceof Error
            ? err.message
            : 'Falha ao acessar IndexedDB.',
      });
    }
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

async function idbClear(storeName: string): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Strips inline base64 data-URL covers from a state copy so a lightweight mirror
 * can stay inside localStorage (~5 MB limit) while full covers live in IndexedDB.
 */
export function buildLightweightLocalStorageMirror(state: LibraryState): {
  mirror: LibraryState;
  extractedCovers: Array<{ key: string; dataUrl: string }>;
} {
  const extractedCovers: Array<{ key: string; dataUrl: string }> = [];

  const editions = state.editions.map((ed) => {
    if (ed.coverUrl && ed.coverUrl.startsWith('data:image/')) {
      const key = `ed:${ed.id}`;
      extractedCovers.push({ key, dataUrl: ed.coverUrl });
      return { ...ed, coverUrl: `idb-cover://${key}` };
    }
    return ed;
  });

  const books = state.books.map((bk) => {
    if (bk.coverUrl && bk.coverUrl.startsWith('data:image/')) {
      const key = bk.editionId ? `ed:${bk.editionId}` : `bk:${bk.id}`;
      if (!extractedCovers.some((c) => c.key === key)) {
        extractedCovers.push({ key, dataUrl: bk.coverUrl });
      }
      return { ...bk, coverUrl: `idb-cover://${key}` };
    }
    return bk;
  });

  return {
    mirror: {
      ...state,
      editions,
      books,
    },
    extractedCovers,
  };
}

export function recordStorageWriteHealth(status: 'ok' | 'degraded' | 'error', error: string | null) {
  lastWriteStatus = status;
  lastWriteError = error;
}

export function getLastStorageWriteHealth(): {
  status: 'ok' | 'degraded' | 'error';
  error: string | null;
} {
  return { status: lastWriteStatus, error: lastWriteError };
}

/**
 * Persists full LibraryState + any embedded data-URL covers to IndexedDB.
 */
export async function saveLibraryStateToIdb(
  state: LibraryState
): Promise<{ ok: boolean; error?: string; quotaExceeded?: boolean }> {
  memoryPrimaryState = state;
  const { extractedCovers } = buildLightweightLocalStorageMirror(state);
  for (const cov of extractedCovers) {
    memoryCovers.set(cov.key, cov.dataUrl);
  }

  if (!isIndexedDbAvailable()) {
    return { ok: false, error: 'IndexedDB indisponível neste ambiente.' };
  }

  for (const cov of extractedCovers) {
    const covRes = await idbPut(STORE_COVERS, cov.dataUrl, cov.key);
    if (!covRes.ok) {
      recordStorageWriteHealth('error', covRes.error ?? 'Erro ao salvar capa no IndexedDB.');
      return covRes;
    }
  }

  const res = await idbPut(STORE_STATE, state, PRIMARY_STATE_KEY);
  if (res.ok) {
    recordStorageWriteHealth('ok', null);
  } else {
    recordStorageWriteHealth('error', res.error ?? 'Erro ao salvar estado no IndexedDB.');
  }
  return res;
}

export async function loadLibraryStateFromIdb(): Promise<LibraryState | null> {
  if (!isIndexedDbAvailable()) return memoryPrimaryState;
  const stored = await idbGet<LibraryState>(STORE_STATE, PRIMARY_STATE_KEY);
  if (!stored) return null;

  // Hydrate any idb-cover:// pointers if present
  const needsCoverHydration =
    stored.editions.some((e) => e.coverUrl?.startsWith('idb-cover://')) ||
    stored.books.some((b) => b.coverUrl?.startsWith('idb-cover://'));

  if (!needsCoverHydration) return stored;

  const hydrateUrl = async (url: string | null | undefined): Promise<string | null> => {
    if (!url) return null;
    if (!url.startsWith('idb-cover://')) return url;
    const key = url.slice('idb-cover://'.length);
    return (await idbGet<string>(STORE_COVERS, key)) ?? memoryCovers.get(key) ?? null;
  };

  const editions = await Promise.all(
    stored.editions.map(async (e) => ({
      ...e,
      coverUrl: await hydrateUrl(e.coverUrl),
    }))
  );
  const books = await Promise.all(
    stored.books.map(async (b) => ({
      ...b,
      coverUrl: await hydrateUrl(b.coverUrl),
    }))
  );

  return {
    ...stored,
    editions,
    books,
  };
}

// Persistent ISBN lookup cache (IndexedDB primary + localStorage/memory fallback)
function loadIsbnCacheFromLocalStorage(): Record<string, StoredIsbnCacheEntry> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(ISBN_CACHE_LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredIsbnCacheEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveIsbnCacheEntryToLocalStorage(entry: StoredIsbnCacheEntry) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const current = loadIsbnCacheFromLocalStorage();
    current[entry.isbn] = entry;
    // Keep localStorage mirror bounded to the 250 most recent entries
    const entries = Object.values(current).sort((a, b) => b.cachedAt.localeCompare(a.cachedAt));
    const bounded: Record<string, StoredIsbnCacheEntry> = {};
    for (const item of entries.slice(0, 250)) {
      bounded[item.isbn] = item;
    }
    window.localStorage.setItem(ISBN_CACHE_LS_KEY, JSON.stringify(bounded));
  } catch {
    // Never fail lookup due to localStorage quota
  }
}

export async function getCachedIsbnEntry(isbn: string): Promise<StoredIsbnCacheEntry | null> {
  const nowIso = new Date().toISOString();
  const mem = memoryIsbnCache.get(isbn);
  if (mem) {
    if (mem.expiresAt > nowIso) return mem;
    memoryIsbnCache.delete(isbn);
  }

  if (isIndexedDbAvailable()) {
    const fromIdb = await idbGet<StoredIsbnCacheEntry>(STORE_ISBN_CACHE, isbn);
    if (fromIdb) {
      if (fromIdb.expiresAt > nowIso) {
        memoryIsbnCache.set(isbn, fromIdb);
        return fromIdb;
      }
    }
  }

  const fromLs = loadIsbnCacheFromLocalStorage()[isbn];
  if (fromLs && fromLs.expiresAt > nowIso) {
    memoryIsbnCache.set(isbn, fromLs);
    return fromLs;
  }

  return null;
}

export async function putCachedIsbnEntry(entry: StoredIsbnCacheEntry): Promise<void> {
  memoryIsbnCache.set(entry.isbn, entry);
  if (isIndexedDbAvailable()) {
    await idbPut(STORE_ISBN_CACHE, entry);
  }
  saveIsbnCacheEntryToLocalStorage(entry);
}

export async function clearIsbnCache(): Promise<void> {
  memoryIsbnCache.clear();
  if (isIndexedDbAvailable()) {
    await idbClear(STORE_ISBN_CACHE);
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(ISBN_CACHE_LS_KEY);
    } catch {
      // ignore
    }
  }
}

export async function getStorageDiagnostics(state: LibraryState): Promise<StorageDiagnostics> {
  const serializedState = JSON.stringify(state);
  const stateBytes = utf8ByteLength(serializedState);

  let coversCount = 0;
  let coversBytes = 0;
  for (const ed of state.editions) {
    if (ed.coverUrl && ed.coverUrl.startsWith('data:image/')) {
      coversCount += 1;
      coversBytes += utf8ByteLength(ed.coverUrl);
    }
  }

  let isbnCacheEntries: StoredIsbnCacheEntry[] = [];
  if (isIndexedDbAvailable()) {
    isbnCacheEntries = await idbGetAll<StoredIsbnCacheEntry>(STORE_ISBN_CACHE);
  } else {
    isbnCacheEntries = Array.from(memoryIsbnCache.values());
  }
  const isbnCacheCount = isbnCacheEntries.length;
  const isbnCacheBytes = utf8ByteLength(JSON.stringify(isbnCacheEntries));

  let localStorageUsedBytes = 0;
  let localStorageWorking = false;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      localStorageWorking = true;
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        const val = window.localStorage.getItem(key) ?? '';
        localStorageUsedBytes += utf8ByteLength(key) + utf8ByteLength(val);
      }
    } catch {
      localStorageWorking = false;
    }
  }

  let browserUsageBytes: number | null = null;
  let browserQuotaBytes: number | null = null;
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.estimate === 'function'
  ) {
    try {
      const estimate = await navigator.storage.estimate();
      browserUsageBytes = typeof estimate.usage === 'number' ? estimate.usage : null;
      browserQuotaBytes = typeof estimate.quota === 'number' ? estimate.quota : null;
    } catch {
      // ignore unsupported storage estimate
    }
  }

  const idbAvail = isIndexedDbAvailable();
  const backend: StorageDiagnostics['backend'] =
    idbAvail && localStorageWorking
      ? 'IndexedDB + localStorage'
      : idbAvail
        ? 'IndexedDB'
        : localStorageWorking
          ? 'localStorage'
          : 'Memória (fallback)';

  // Realistic estimate for 5,000 copies:
  // ~2.1 KB relational JSON metadata per copy (~10.5 MB) + ~22 KB compressed JPEG cover (~110 MB)
  const avgMetaPerCopy = state.copies.length > 0
    ? Math.max(1200, Math.round((stateBytes - coversBytes) / state.copies.length))
    : 2100;
  const avgCoverBytes = coversCount > 0 ? Math.round(coversBytes / coversCount) : 22 * 1024;
  const estimated5000Bytes = 5000 * (avgMetaPerCopy + avgCoverBytes);

  return {
    backend,
    indexedDbAvailable: idbAvail,
    stateBytes,
    coversCount,
    coversBytes,
    isbnCacheCount,
    isbnCacheBytes,
    localStorageUsedBytes,
    browserUsageBytes,
    browserQuotaBytes,
    estimated5000Bytes,
    lastWriteStatus,
    lastWriteError,
  };
}
