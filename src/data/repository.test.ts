import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptyLibraryState,
  libraryRepository,
  migrateLibraryState,
} from './repository';
import { createInitialIntakePreviewState, processSmartScan } from './intakePreview';
import {
  applyDashboardPresetToPreview,
  createInitialLibraryPreviewState,
} from './libraryPreview';
import { SEED_BOOKCASES } from './seed';
import { LibraryState } from '../types/library';

function buildMinimalRealState(): LibraryState {
  const now = new Date().toISOString();
  return {
    version: 3,
    revision: 4,
    updatedAt: now,
    settings: {
      ownerName: 'Leitora',
      ownerHandle: '@acervo',
      yearlyReadingGoal: 24,
      theme: 'light',
      sidebarCollapsed: false,
      defaultBookCapacityPerShelf: 30,
    },
    bookcases: SEED_BOOKCASES.map((bc) => ({
      ...bc,
      shelves: bc.shelves.map((s) => ({ ...s })),
    })),
    authors: [
      {
        id: 'auth-1',
        name: 'Clarice Lispector',
        nationality: 'Brasil',
        continent: 'América do Sul',
        gender: 'feminino',
        ethnicIdentity: 'branca',
        originalLanguage: 'Português',
      },
    ],
    series: [],
    works: [
      {
        id: 'wrk-1',
        workKey: 'a-hora-da-estrela::clarice-lispector',
        title: 'A Hora da Estrela',
        authorIds: ['auth-1'],
        originalPublicationYear: 1977,
        originalLanguage: 'Português',
        genres: ['Romance'],
        subgenres: [],
        seriesId: null,
        seriesVolume: null,
        arcoCodes: [],
        bibliographicClassifications: [],
        personalTags: [],
        narrativeRepresentations: [],
        contentPotential: 'nenhum',
      },
    ],
    editions: [
      {
        id: 'ed-1',
        workId: 'wrk-1',
        isbn13: '9788532530769',
        publisher: 'Rocco',
        publicationYear: 2017,
        translators: [],
        illustrators: [],
        language: 'Português',
        pages: 88,
        format: 'impresso',
        bindingType: 'brochura',
        coverUrl: null,
        coverTone: '#1e5641',
        hasCover: false,
      },
    ],
    copies: [
      {
        id: 'cp-1',
        editionId: 'ed-1',
        bookcaseId: 'bc-e07',
        shelfId: 'sh-e07-01',
        shelfPosition: 1,
        spineThicknessMm: null,
        condition: 'bom',
        acquisitionDate: '2026-12-30',
        acquisitionType: 'comprado',
        pricePaid: null,
        autographed: false,
        loaned: false,
        registeredAt: now,
        isPartnership: false,
        reviewStatus: 'nao_aplicavel',
        forDeclutter: false,
        awaitingReview: false,
      },
    ],
    readingRecords: [],
    books: [],
    favorites: [
      {
        id: 'fav-1',
        targetKey: 'pagina:estantes',
        kind: 'pagina',
        label: 'Estantes',
        originLabel: 'Estantes',
        view: 'estantes',
        createdAtLabel: 'Hoje',
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        period: 'hoje',
        title: 'Livro cadastrado',
        context: 'A Hora da Estrela',
        timeLabel: '10:00',
        read: false,
        action: { kind: 'ver_pendencias', label: 'Ver pendências' },
      },
    ],
    recentSearches: [
      {
        id: 'rec-1',
        query: 'E07-P01',
        label: 'E07-P01',
        kindLabel: 'Estante',
      },
    ],
    dashboardLayout: {
      order: ['continuar', 'lendo', 'estantes'],
      visible: { continuar: true, lendo: true, estantes: true },
    },
    intake: {
      defaults: {
        bookcaseCode: 'E07',
        shelfNumber: 1,
        awaitingShelf: false,
        status: 'nao_lido',
        keepDefaultsOnNext: true,
      },
      readerPaused: false,
      soundEnabled: true,
      bulkTab: 'lista',
      listRawText: '9788532530769',
      queue: [
        {
          id: 'q-1',
          order: 1,
          origin: 'leitor_usb',
          rawCode: '9788532530769',
          code: '9788532530769',
          publicationKind: 'livro',
          title: 'A Hora da Estrela',
          author: 'Clarice Lispector',
          coverUrl: null,
          hasCover: false,
          bookcaseCode: 'E07',
          shelfNumber: 1,
          locationCode: 'E07-P01',
          positionOnShelf: 2,
          readingStatus: 'nao_lido',
          status: 'pronto',
          duplicateResolution: 'pular',
          createdAtLabel: '10:05:00',
          isTestCode: false,
        },
      ],
      scanEvents: [],
      manualSavedIds: ['m-1'],
      nextOrder: 2,
    },
  };
}

test('migration preserves real entities and all persisted shell/intake fields', () => {
  const original = buildMinimalRealState();
  const migrated = migrateLibraryState(original);
  assert.ok(migrated);

  assert.equal(migrated.version, 3);
  assert.equal(migrated.bookcases.length, 10);
  const totalShelves = migrated.bookcases.reduce((acc, bc) => acc + bc.shelves.length, 0);
  assert.equal(totalShelves, 71);

  assert.equal(migrated.works.length, 1);
  assert.equal(migrated.editions.length, 1);
  assert.equal(migrated.copies.length, 1);
  assert.equal(migrated.copies[0].shelfPosition, 1);
  assert.equal(migrated.favorites?.length, 1);
  assert.equal(migrated.notifications?.length, 1);
  assert.equal(migrated.recentSearches?.length, 1);
  assert.deepEqual(migrated.dashboardLayout?.order, ['continuar', 'lendo', 'estantes']);
  assert.equal(migrated.intake?.queue.length, 1);
  assert.equal(migrated.intake?.manualSavedIds.length, 1);
  assert.equal(migrated.intake?.nextOrder, 2);
});

test('exportJson and importJson round-trip preserves queue, favorites, notifications and work/edition/copy separation', () => {
  const original = buildMinimalRealState();
  const json = libraryRepository.exportJson(original);
  const parsed = libraryRepository.importJson(json);

  assert.equal(parsed.error, undefined);
  assert.ok(parsed.state);
  assert.equal(parsed.state.works[0].id, 'wrk-1');
  assert.equal(parsed.state.editions[0].id, 'ed-1');
  assert.equal(parsed.state.copies[0].id, 'cp-1');
  assert.equal(parsed.state.intake?.queue.length, 1);
  assert.equal(parsed.state.favorites?.length, 1);
  assert.equal(parsed.state.notifications?.length, 1);
});

test('clearAll clears books, authors, and intake queue while preserving official 10 bookcases and 71 shelves', () => {
  const original = buildMinimalRealState();
  const cleared = libraryRepository.clearAll(original);

  assert.equal(cleared.works.length, 0);
  assert.equal(cleared.editions.length, 0);
  assert.equal(cleared.copies.length, 0);
  assert.equal(cleared.books.length, 0);
  assert.equal(cleared.authors.length, 0);
  assert.equal(cleared.notifications?.length, 0);
  assert.equal(cleared.intake?.queue.length, 0);
  assert.equal(cleared.bookcases.length, 10);
  assert.equal(
    cleared.bookcases.reduce((acc, bc) => acc + bc.shelves.length, 0),
    71
  );
  assert.equal(cleared.favorites?.length, 1);
});

test('createEmptyLibraryState starts with zero books/mocks and official 10 bookcases / 71 shelves', () => {
  const empty = createEmptyLibraryState();
  assert.equal(empty.books.length, 0);
  assert.equal(empty.works.length, 0);
  assert.equal(empty.editions.length, 0);
  assert.equal(empty.copies.length, 0);
  assert.equal(empty.authors.length, 0);
  assert.equal(empty.series.length, 0);
  assert.equal(empty.favorites?.length, 0);
  assert.equal(empty.notifications?.length, 0);
  assert.equal(empty.bookcases.length, 10);
  assert.equal(
    empty.bookcases.reduce((acc, bc) => acc + bc.shelves.length, 0),
    71
  );
});

test('processSmartScan with disableMockCatalog ignores INTAKE_MOCK_CATALOG and queues async lookup', () => {
  const initial = createInitialIntakePreviewState();
  const res = processSmartScan(initial, '9788535914061', {
    origin: 'leitor_usb',
    disableMockCatalog: true,
    existingLibraryIsbns: new Map(),
  });
  assert.equal(res.state.queue.length, 1);
  assert.equal(res.state.queue[0].title, '');
  assert.equal(res.state.queue[0].lookupStatus, 'loading');
  assert.ok(res.queuedItemForLookup);
});

test('applyDashboardPresetToPreview resolves real bookcase IDs (est-1) and authorId/sem_classificacao', () => {
  const base = createInitialLibraryPreviewState();
  const withBookcase = applyDashboardPresetToPreview(base, { bookcaseId: 'est-1' });
  assert.equal(withBookcase.filters.bookcaseCode, 'E01');

  const withAuthor = applyDashboardPresetToPreview(base, {
    authorId: 'auth-1',
    flag: 'sem_classificacao',
  });
  assert.equal(withAuthor.filters.authorId, 'auth-1');
  assert.equal(withAuthor.filters.flag, 'sem_classificacao');
});
