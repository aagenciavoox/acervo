import {
  LegacyContentRecord,
  LibraryState,
  SchemaBackupMeta,
} from '../types/library';
import {
  CURRENT_SCHEMA_VERSION,
  PRE_MIGRATION_BACKUP_PREFIX,
  materializeBooksFromEntities,
  migrateFlatBooksToRelational,
  normalizeAuthor,
} from '../lib/dataModel';
import { DEFAULT_ARCO_CATEGORIES, SEED_BOOKCASES, createSeedState } from './seed';
import {
  buildLightweightLocalStorageMirror,
  isIndexedDbAvailable,
  isQuotaExceededError,
  loadLibraryStateFromIdb,
  recordStorageWriteHealth,
  saveLibraryStateToIdb,
} from '../lib/localDb';

const STORAGE_KEY = 'acervo_library_state_v1';

export function createEmptyLibraryState(): LibraryState {
  return {
    version: CURRENT_SCHEMA_VERSION,
    revision: 1,
    updatedAt: new Date().toISOString(),
    works: [],
    editions: [],
    copies: [],
    readingRecords: [],
    books: [],
    authors: [],
    series: [],
    bookcases: SEED_BOOKCASES.map((bc) => ({
      ...bc,
      shelves: bc.shelves.map((s) => ({ ...s })),
    })),
    settings: {
      ownerName: 'Minha Biblioteca',
      ownerHandle: 'Acervo local',
      theme: 'light',
      yearlyReadingGoal: 24,
      defaultBookCapacityPerShelf: 16,
    },
    arcoCategories: DEFAULT_ARCO_CATEGORIES,
    legacyContents: [],
    schemaBackups: [],
    favorites: [],
    notifications: [],
    recentSearches: [],
  };
}

export interface SaveResult {
  revision: number;
  updatedAt: string;
  ok: boolean;
  error?: string;
  warning?: string;
  quotaExceeded?: boolean;
}

export interface LibraryRepository {
  load(): LibraryState;
  save(state: LibraryState): SaveResult;
  resetToSeed(): LibraryState;
  clearAll(current: LibraryState): LibraryState;
  exportJson(state: LibraryState): string;
  exportCsv(state: LibraryState): string;
  importJson(raw: string): { state?: LibraryState; error?: string };
  getPreMigrationBackup(backupKey: string): string | null;
  restorePreMigrationBackup(backupKey: string): { state?: LibraryState; error?: string };
}

function isValidBaseState(candidate: unknown): candidate is Partial<LibraryState> & {
  books: LibraryState['books'];
  authors: LibraryState['authors'];
  series: LibraryState['series'];
  bookcases: LibraryState['bookcases'];
  settings: LibraryState['settings'];
} {
  if (!candidate || typeof candidate !== 'object') return false;
  const s = candidate as Partial<LibraryState>;
  return (
    Array.isArray(s.books) &&
    Array.isArray(s.authors) &&
    Array.isArray(s.series) &&
    Array.isArray(s.bookcases) &&
    typeof s.settings === 'object' &&
    s.settings !== null
  );
}

function savePreMigrationBackup(rawJson: string, fromVersion: number, booksCount: number, authorsCount: number): SchemaBackupMeta {
  const createdAt = new Date().toISOString();
  const backupKey = `${PRE_MIGRATION_BACKUP_PREFIX}${fromVersion}_${Date.now()}`;
  try {
    window.localStorage.setItem(backupKey, rawJson);
  } catch {
    // Even if storage quota prevents persisting backup copy, record metadata without failing load
  }
  return {
    backupKey,
    fromVersion,
    toVersion: CURRENT_SCHEMA_VERSION,
    createdAt,
    booksCount,
    authorsCount,
  };
}

function hasRelationalCollections(raw: Record<string, unknown>): boolean {
  return (
    Array.isArray(raw.works) &&
    Array.isArray(raw.editions) &&
    Array.isArray(raw.copies) &&
    Array.isArray(raw.readingRecords)
  );
}

/**
 * Migrates any older saved state or imported JSON without discarding
 * existing records, preserving legacy Conteúdos entries and converting
 * flat v1/v2 `books[]` into normalized v3 entities (Author, Work, Edition,
 * Copy, ReadingRecord).
 */
export function migrateLibraryState(
  candidate: unknown,
  options?: { backupMeta?: SchemaBackupMeta }
): LibraryState | null {
  if (!isValidBaseState(candidate)) return null;

  const raw = candidate as Record<string, unknown>;
  const now = new Date().toISOString();

  const existingLegacy: LegacyContentRecord[] = Array.isArray(raw.legacyContents)
    ? (raw.legacyContents as LegacyContentRecord[]).filter(
        (item) => item && typeof item === 'object'
      )
    : [];

  const capturedLegacy: LegacyContentRecord[] = [...existingLegacy];
  const seenIds = new Set(capturedLegacy.map((item) => item.id));

  for (const legacyKey of ['conteudos', 'contents', 'editorialRecords', 'parcerias']) {
    const value = raw[legacyKey];
    if (Array.isArray(value)) {
      value.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object') return;
        const entryObj = entry as Record<string, unknown>;
        const id =
          typeof entryObj.id === 'string' && entryObj.id.trim()
            ? `legacy-${legacyKey}-${entryObj.id}`
            : `legacy-${legacyKey}-${idx}`;
        if (!seenIds.has(id)) {
          seenIds.add(id);
          capturedLegacy.push({
            id,
            source: legacyKey,
            preservedAt: now,
            data: entryObj,
          });
        }
      });
    } else if (value && typeof value === 'object') {
      const id = `legacy-${legacyKey}-root`;
      if (!seenIds.has(id)) {
        seenIds.add(id);
        capturedLegacy.push({
          id,
          source: legacyKey,
          preservedAt: now,
          data: value as Record<string, unknown>,
        });
      }
    }
  }

  const arcoCategories = Array.isArray(raw.arcoCategories)
    ? (raw.arcoCategories as LibraryState['arcoCategories'])
    : DEFAULT_ARCO_CATEGORIES;

  const existingBackups: SchemaBackupMeta[] = Array.isArray(raw.schemaBackups)
    ? (raw.schemaBackups as SchemaBackupMeta[]).filter((b) => b && typeof b === 'object')
    : [];
  const schemaBackups = options?.backupMeta
    ? [options.backupMeta, ...existingBackups].slice(0, 10)
    : existingBackups;

  const rawVersion = typeof raw.version === 'number' ? raw.version : 1;

  let works: LibraryState['works'];
  let editions: LibraryState['editions'];
  let copies: LibraryState['copies'];
  let readingRecords: LibraryState['readingRecords'];
  let authors: LibraryState['authors'];
  let books: LibraryState['books'];

  if (rawVersion >= CURRENT_SCHEMA_VERSION && hasRelationalCollections(raw)) {
    authors = candidate.authors.map(normalizeAuthor);
    works = raw.works as LibraryState['works'];
    editions = raw.editions as LibraryState['editions'];
    copies = raw.copies as LibraryState['copies'];
    readingRecords = raw.readingRecords as LibraryState['readingRecords'];
    books =
      copies.length > 0 || candidate.books.length === 0
        ? materializeBooksFromEntities({ works, editions, copies, readingRecords })
        : candidate.books;
  } else {
    const relational = migrateFlatBooksToRelational(candidate.books, candidate.authors);
    authors = relational.authors;
    works = relational.works;
    editions = relational.editions;
    copies = relational.copies;
    readingRecords = relational.readingRecords;
    books = materializeBooksFromEntities({ works, editions, copies, readingRecords });
  }

  const favorites = Array.isArray(raw.favorites) ? raw.favorites : [];
  const notifications = Array.isArray(raw.notifications) ? raw.notifications : [];
  const recentSearches = Array.isArray(raw.recentSearches) ? raw.recentSearches : [];
  const dashboardLayout =
    raw.dashboardLayout && typeof raw.dashboardLayout === 'object'
      ? (raw.dashboardLayout as LibraryState['dashboardLayout'])
      : undefined;
  const intake =
    raw.intake && typeof raw.intake === 'object'
      ? (raw.intake as LibraryState['intake'])
      : undefined;

  return {
    version: CURRENT_SCHEMA_VERSION,
    revision: typeof raw.revision === 'number' ? raw.revision : 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    works,
    editions,
    copies,
    readingRecords,
    books,
    authors,
    series: candidate.series,
    bookcases: candidate.bookcases,
    settings: candidate.settings,
    arcoCategories,
    legacyContents: capturedLegacy,
    schemaBackups,
    favorites,
    notifications,
    recentSearches,
    dashboardLayout,
    intake,
  };
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const libraryRepository: LibraryRepository = {
  load(): LibraryState {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const empty = createEmptyLibraryState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
        return empty;
      }
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const rawVersion = typeof parsed?.version === 'number' ? parsed.version : 1;
      const needsRelationalMigration =
        rawVersion < CURRENT_SCHEMA_VERSION || !hasRelationalCollections(parsed);

      const backupMeta =
        needsRelationalMigration && isValidBaseState(parsed)
          ? savePreMigrationBackup(raw, rawVersion, parsed.books.length, parsed.authors.length)
          : undefined;

      const migrated = migrateLibraryState(parsed, { backupMeta });
      if (migrated) {
        const needsPersist =
          needsRelationalMigration ||
          !Array.isArray(parsed.legacyContents) ||
          !Array.isArray(parsed.arcoCategories);
        if (needsPersist) {
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          } catch {
            // Ignore write errors during passive migration
          }
        }
        return migrated;
      }
    } catch {
      // Fallback to empty state if storage is unavailable or corrupted
    }
    const empty = createEmptyLibraryState();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    } catch {
      // Ignore storage write errors in restricted browsing contexts
    }
    return empty;
  },

  save(state: LibraryState): SaveResult {
    const updatedAt = new Date().toISOString();
    const nextState: LibraryState = {
      ...state,
      version: CURRENT_SCHEMA_VERSION,
      revision: (state.revision ?? 0) + 1,
      updatedAt,
    };

    // Always persist complete state (including base64 covers) to IndexedDB when available
    const idbAvailable = isIndexedDbAvailable();
    if (idbAvailable) {
      void saveLibraryStateToIdb(nextState);
    }

    if (typeof window === 'undefined' || !window.localStorage) {
      if (idbAvailable) {
        recordStorageWriteHealth('ok', null);
        return { revision: nextState.revision, updatedAt, ok: true };
      }
      recordStorageWriteHealth('degraded', 'Armazenamento local indisponível neste ambiente.');
      return {
        revision: nextState.revision,
        updatedAt,
        ok: true,
        warning: 'Armazenamento persistente indisponível neste ambiente; alterações mantidas em memória.',
      };
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      recordStorageWriteHealth('ok', null);
      return { revision: nextState.revision, updatedAt, ok: true };
    } catch (primaryErr) {
      const quotaExceeded = isQuotaExceededError(primaryErr);
      // Fallback 1: store lightweight mirror in localStorage without inline base64 covers
      try {
        const { mirror } = buildLightweightLocalStorageMirror(nextState);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mirror));
        recordStorageWriteHealth(
          'degraded',
          'Capas locais movidas para o IndexedDB para economizar espaço no localStorage.'
        );
        return {
          revision: nextState.revision,
          updatedAt,
          ok: true,
          warning: 'Capas armazenadas exclusivamente no IndexedDB devido ao limite do localStorage.',
        };
      } catch (mirrorErr) {
        const mirrorQuota = quotaExceeded || isQuotaExceededError(mirrorErr);
        // Fallback 2: if IndexedDB is available, full dataset (up to 5.000+ exemplares) lives safely in IndexedDB
        if (idbAvailable) {
          recordStorageWriteHealth(
            'degraded',
            'Acervo acima do limite do localStorage (~5 MB); persistência ativa via IndexedDB.'
          );
          return {
            revision: nextState.revision,
            updatedAt,
            ok: true,
            quotaExceeded: mirrorQuota,
            warning: 'Dados completos salvos no IndexedDB (localStorage atingiu o limite de 5 MB).',
          };
        }
        const errorMsg = mirrorQuota
          ? 'Espaço de armazenamento local esgotado. Exporte um backup JSON imediatamente e libere espaço.'
          : 'Não foi possível salvar neste aparelho (armazenamento indisponível).';
        recordStorageWriteHealth('error', errorMsg);
        return {
          revision: state.revision,
          updatedAt: state.updatedAt,
          ok: false,
          quotaExceeded: mirrorQuota,
          error: errorMsg,
        };
      }
    }
  },

  resetToSeed(): LibraryState {
    const seed = createSeedState();
    if (isIndexedDbAvailable()) {
      void saveLibraryStateToIdb(seed);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Ignore storage write error
    }
    return seed;
  },

  clearAll(current: LibraryState): LibraryState {
    const next: LibraryState = {
      ...current,
      version: CURRENT_SCHEMA_VERSION,
      revision: (current.revision ?? 0) + 1,
      updatedAt: new Date().toISOString(),
      works: [],
      editions: [],
      copies: [],
      readingRecords: [],
      books: [],
      authors: [],
      series: [],
      legacyContents: current.legacyContents ?? [],
      schemaBackups: current.schemaBackups ?? [],
      favorites: current.favorites ?? [],
      notifications: [],
      recentSearches: [],
      intake: current.intake
        ? {
            ...current.intake,
            queue: [],
            scanEvents: [],
            manualSavedIds: [],
            listRawText: '',
            nextOrder: 1,
          }
        : undefined,
    };
    if (isIndexedDbAvailable()) {
      void saveLibraryStateToIdb(next);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    return next;
  },

  exportJson(state: LibraryState): string {
    return JSON.stringify(state, null, 2);
  },

  exportCsv(state: LibraryState): string {
    const authorsById = new Map(state.authors.map((a) => [a.id, a.name]));
    const bookcasesById = new Map(state.bookcases.map((bc) => [bc.id, bc]));
    const seriesById = new Map(state.series.map((s) => [s.id, s.name]));
    const worksById = new Map(state.works.map((w) => [w.id, w]));
    const editionsById = new Map(state.editions.map((e) => [e.id, e]));
    const copiesById = new Map(state.copies.map((c) => [c.id, c]));
    const readingsById = new Map(state.readingRecords.map((r) => [r.id, r]));

    const header = [
      'ID Obra',
      'ID Edição',
      'ID Exemplar',
      'Título',
      'Título original',
      'Autores',
      'ISBN-10',
      'ISBN-13',
      'Editora',
      'Selo',
      'Ano',
      'Páginas',
      'Páginas lidas',
      'Formato',
      'Acabamento',
      'Gênero',
      'Subgênero',
      'Temáticas',
      'Série',
      'Volume',
      'Status',
      'Nº Leitura',
      'Avaliação',
      'Motivo abandono',
      'Aquisição',
      'Data aquisição',
      'Valor pago',
      'Conservação',
      'Autografado',
      'Emprestado',
      'Estante',
      'Prateleira',
      'Posição',
      'Parceria',
      'Status resenha',
      'Link resenha',
      'Potencial conteúdo',
      'Desapego',
      'Código ARCO',
    ].join(';');

    const rows = state.books.map((book) => {
      const bc = book.bookcaseId ? bookcasesById.get(book.bookcaseId) : undefined;
      const sh = bc?.shelves.find((s) => s.id === book.shelfId);
      const work = book.workId ? worksById.get(book.workId) : undefined;
      const edition = book.editionId ? editionsById.get(book.editionId) : undefined;
      const copy = book.copyId ? copiesById.get(book.copyId) : undefined;
      const reading = book.readingRecordId ? readingsById.get(book.readingRecordId) : undefined;

      return [
        work?.id ?? book.workId ?? '',
        edition?.id ?? book.editionId ?? '',
        copy?.id ?? book.id,
        book.title,
        work?.originalTitle ?? '',
        book.authorIds.map((id) => authorsById.get(id) ?? '').join(' | '),
        edition?.isbn10 ?? '',
        edition?.isbn13 ?? book.isbn ?? '',
        book.publisher,
        edition?.imprint ?? '',
        book.publicationYear ?? '',
        book.pages,
        book.pagesRead,
        edition?.format ?? '',
        edition?.bindingType ?? '',
        book.genre,
        book.subgenre ?? '',
        book.themes.join(' | '),
        book.seriesId ? seriesById.get(book.seriesId) ?? '' : '',
        book.seriesVolume ?? '',
        book.status,
        reading?.readingNumber ?? 1,
        book.rating ?? '',
        reading?.abandonmentReason ?? '',
        book.acquisitionType,
        book.acquisitionDate,
        copy?.pricePaid ?? '',
        copy?.condition ?? '',
        copy?.autographed ? 'Sim' : 'Não',
        copy?.loaned ? 'Sim' : 'Não',
        bc?.code ?? '',
        sh ? `P${sh.number}` : '',
        copy?.shelfPosition ?? '',
        book.isPartnership ? 'Sim' : 'Não',
        book.reviewStatus,
        book.reviewUrl ?? '',
        book.contentPotential,
        book.forDeclutter ? 'Sim' : 'Não',
        work?.arcoCodes.join(' | ') || book.arcoCode || '',
      ]
        .map(escapeCsvCell)
        .join(';');
    });

    return [header, ...rows].join('\n');
  },

  importJson(raw: string): { state?: LibraryState; error?: string } {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!isValidBaseState(parsed)) {
        return { error: 'Arquivo JSON inválido ou incompatível com o formato do Acervo.' };
      }
      const rawVersion = typeof parsed.version === 'number' ? parsed.version : 1;
      const needsRelationalMigration =
        rawVersion < CURRENT_SCHEMA_VERSION || !hasRelationalCollections(parsed);
      const backupMeta = needsRelationalMigration
        ? savePreMigrationBackup(raw, rawVersion, parsed.books.length, parsed.authors.length)
        : undefined;

      const migrated = migrateLibraryState(parsed, { backupMeta });
      if (!migrated) {
        return { error: 'Arquivo JSON inválido ou incompatível com o formato do Acervo.' };
      }
      const next: LibraryState = {
        ...migrated,
        revision: (migrated.revision ?? 1) + 1,
        updatedAt: new Date().toISOString(),
      };
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      }
      if (isIndexedDbAvailable()) {
        void saveLibraryStateToIdb(next);
      }
      return { state: next };
    } catch {
      return { error: 'Não foi possível ler o arquivo JSON. Verifique a formatação.' };
    }
  },

  getPreMigrationBackup(backupKey: string): string | null {
    try {
      return window.localStorage.getItem(backupKey);
    } catch {
      return null;
    }
  },

  restorePreMigrationBackup(backupKey: string): { state?: LibraryState; error?: string } {
    const raw = this.getPreMigrationBackup(backupKey);
    if (!raw) {
      return { error: 'Backup pré-migração não encontrado neste navegador.' };
    }
    return this.importJson(raw);
  },
};

/**
 * Safely hydrates a newer/richer LibraryState from IndexedDB (including cover binaries
 * offloaded from localStorage), OR migrates existing localStorage records into IndexedDB
 * without ever discarding existing user data.
 */
export async function hydrateLibraryFromIndexedDb(
  currentState: LibraryState
): Promise<LibraryState | null> {
  if (!isIndexedDbAvailable()) return null;

  const idbRaw = await loadLibraryStateFromIdb();
  if (!idbRaw) {
    // First run with IndexedDB: mirror existing localStorage records into IndexedDB safely
    if (
      currentState.copies.length > 0 ||
      currentState.books.length > 0 ||
      (currentState.intake?.queue?.length ?? 0) > 0
    ) {
      await saveLibraryStateToIdb(currentState);
    }
    return null;
  }

  const migrated = migrateLibraryState(idbRaw);
  if (!migrated) return null;

  const currentHasIdbPointers =
    currentState.editions.some((e) => e.coverUrl?.startsWith('idb-cover://')) ||
    currentState.books.some((b) => b.coverUrl?.startsWith('idb-cover://'));

  const idbIsNewer = (migrated.revision ?? 0) > (currentState.revision ?? 0);
  const idbHasMoreCopies =
    migrated.copies.length > currentState.copies.length && currentState.copies.length === 0;

  if (idbIsNewer || idbHasMoreCopies || currentHasIdbPointers) {
    return migrated;
  }

  // Otherwise localStorage is equal or newer — sync IndexedDB to match
  if ((currentState.revision ?? 0) > (migrated.revision ?? 0)) {
    await saveLibraryStateToIdb(currentState);
  }
  return null;
}

export const SAMPLE_ISBN_CATALOG: Record<
  string,
  {
    title: string;
    authorName: string;
    publisher: string;
    publicationYear: number;
    pages: number;
    genre: string;
    subgenre?: string;
    originalLanguage: string;
  }
> = {
  '9788535933390': {
    title: 'O Avesso da Pele',
    authorName: 'Jeferson Tenório',
    publisher: 'Companhia das Letras',
    publicationYear: 2020,
    pages: 192,
    genre: 'Romance',
    subgenre: 'Ficção brasileira',
    originalLanguage: 'Português',
  },
  '9788535914061': {
    title: 'Capitães da Areia',
    authorName: 'Jorge Amado',
    publisher: 'Companhia das Letras',
    publicationYear: 1937,
    pages: 280,
    genre: 'Romance',
    subgenre: 'Clássico brasileiro',
    originalLanguage: 'Português',
  },
  '9788501114785': {
    title: 'Vidas Secas',
    authorName: 'Graciliano Ramos',
    publisher: 'Record',
    publicationYear: 1938,
    pages: 176,
    genre: 'Romance',
    subgenre: 'Regionalismo',
    originalLanguage: 'Português',
  },
  '9788576573135': {
    title: 'Duna',
    authorName: 'Frank Herbert',
    publisher: 'Aleph',
    publicationYear: 1965,
    pages: 680,
    genre: 'Ficção Científica',
    subgenre: 'Ópera espacial',
    originalLanguage: 'Inglês',
  },
  '9788576573005': {
    title: 'Neuromancer',
    authorName: 'William Gibson',
    publisher: 'Aleph',
    publicationYear: 1984,
    pages: 320,
    genre: 'Ficção Científica',
    subgenre: 'Cyberpunk',
    originalLanguage: 'Inglês',
  },
};
