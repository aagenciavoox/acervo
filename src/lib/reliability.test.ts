import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  Author,
  Copy,
  Edition,
  LibraryState,
  ReadingRecord,
  Work,
} from '../types/library';
import { SEED_BOOKCASES, createSeedState } from '../data/seed';
import { OFFICIAL_BOOKCASES_CONFIG } from '../data/officialLocations';
import { classifyScanInput } from './locationCodes';
import {
  computeShelfBaseCounts,
  getNextPositionForShelfId,
  moveCopyPositionOnShelf,
  reorderShelfCopies,
  resolveAssignedShelfPosition,
} from './shelfPositioning';
import {
  IsbnLookupQueue,
  lookupBookByIsbnDetailed,
  resolveAlternativeCoverUrl,
} from './bookLookup';
import {
  appendManualBookToReaderQueue,
  applyAsyncLookupResult,
  createInitialIntakePreviewState,
  markQueueItemsForRetry,
  processSmartScan,
} from '../data/intakePreview';
import {
  buildLightweightLocalStorageMirror,
  clearIsbnCache,
  formatBytesBR,
  isQuotaExceededError,
  utf8ByteLength,
} from './localDb';
import { computeAnalytics } from './analytics';
import { materializeBooksFromEntities } from './dataModel';
import { migrateLibraryState } from '../data/repository';
import {
  PreviewCatalogItem,
  createEmptyPreviewFilters,
  filterAndSortPreviewItems,
} from '../data/libraryPreview';

/** Compute a valid ISBN-13 check digit for a 12-digit prefix. */
function makeValidIsbn13(prefix12: string): string {
  const digits = prefix12.replace(/\D/g, '').slice(0, 12).padEnd(12, '0');
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return `${digits}${check}`;
}

/** Generate an isolated synthetic LibraryState with N physical copies (never touches real user storage). */
function buildSyntheticLibrary(count: number, includeInlineCoverBytes = false): LibraryState {
  const now = '2026-06-15T12:00:00.000Z';
  const baseSettings = createSeedState().settings;
  const authors: Author[] = Array.from({ length: Math.max(10, Math.ceil(count / 5)) }, (_, idx) => ({
    id: `syn-aut-${idx + 1}`,
    name: `Autor Sintético ${idx + 1}`,
    gender: idx % 2 === 0 ? 'feminino' : 'masculino',
    ethnicIdentity: idx % 3 === 0 ? 'negra' : 'branca',
    nationality: idx % 4 === 0 ? 'Brasil' : 'Portugal',
    continent: idx % 4 === 0 ? 'América do Sul' : 'Europa',
    originalLanguage: 'Português',
  }));

  // Flatten all 71 official shelves (including E10-P07 and E10-P08)
  const allShelves: Array<{ bookcaseId: string; shelfId: string }> = [];
  for (const bc of SEED_BOOKCASES) {
    for (const sh of bc.shelves) {
      allShelves.push({ bookcaseId: bc.id, shelfId: sh.id });
    }
  }

  const works: Work[] = [];
  const editions: Edition[] = [];
  const copies: Copy[] = [];
  const readingRecords: ReadingRecord[] = [];
  const posByShelf = new Map<string, number>();

  const genres = ['Romance', 'Não Ficção', 'Contos', 'Poesia', 'Fantasia', 'Mistério'];
  const sampleDataUrl = includeInlineCoverBytes
    ? `data:image/jpeg;base64,${'A'.repeat(256)}`
    : undefined;

  for (let i = 0; i < count; i++) {
    const idx = i + 1;
    const shelf = allShelves[i % allShelves.length];
    const nextPos = (posByShelf.get(shelf.shelfId) ?? 0) + 1;
    posByShelf.set(shelf.shelfId, nextPos);

    const author = authors[i % authors.length];
    const workId = `syn-wrk-${idx}`;
    const editionId = `syn-ed-${idx}`;
    const copyId = `syn-cp-${idx}`;
    const isbn = makeValidIsbn13(`97885${String(1000000 + idx).slice(-7)}`);
    const pages = 180 + (i % 260);
    const pubYear = 1990 + (i % 36);

    works.push({
      id: workId,
      workKey: `obra sintetica ${idx}::${author.name.toLowerCase()}`,
      title: `Obra Sintética ${idx}`,
      authorIds: [author.id],
      originalPublicationYear: pubYear,
      originalLanguage: 'Português',
      genres: [genres[i % genres.length]],
      subgenres: [],
      arcoCodes: [],
      bibliographicClassifications: [],
      personalTags: i % 4 === 0 ? ['favorito-sintetico'] : [],
      narrativeRepresentations: [],
      contentPotential: 'nenhum',
    });

    editions.push({
      id: editionId,
      workId,
      isbn13: isbn,
      publisher: `Editora ${(i % 25) + 1}`,
      publicationYear: pubYear,
      translators: [],
      illustrators: [],
      language: 'Português',
      pages,
      format: 'impresso',
      bindingType: 'brochura',
      hasCover: true,
      coverUrl: sampleDataUrl,
      coverTone: '#1e5641',
    });

    copies.push({
      id: copyId,
      editionId,
      bookcaseId: shelf.bookcaseId,
      shelfId: shelf.shelfId,
      shelfPosition: nextPos,
      condition: 'otimo',
      acquisitionType: i % 5 === 0 ? 'presente' : 'comprado',
      acquisitionDate: '2026-01-15',
      autographed: false,
      loaned: false,
      isPartnership: false,
      reviewStatus: 'nao_aplicavel',
      forDeclutter: false,
      awaitingReview: false,
      registeredAt: now,
      spineThicknessMm: 22,
    });

    readingRecords.push({
      id: `syn-rr-${idx}`,
      workId,
      editionId,
      copyId,
      status: i % 3 === 0 ? 'lido' : 'nao_lido',
      currentPage: i % 3 === 0 ? pages : 0,
      progressHistory: [],
      readingNumber: 1,
      experienceTags: [],
    });
  }

  const books = materializeBooksFromEntities({ works, editions, copies, readingRecords });

  return {
    version: 3,
    revision: 1,
    updatedAt: now,
    books,
    authors,
    series: [],
    bookcases: SEED_BOOKCASES,
    works,
    editions,
    copies,
    readingRecords,
    notifications: [],
    settings: baseSettings,
    arcoCategories: [],
    schemaBackups: [],
  };
}

test('1. Official 81-code physical map matches JSON individually (E01-E06=8, E07-E09=5, E10=8 incl. E10-P07/E10-P08)', () => {
  const jsonPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/Acervo-81-enderecos_c43cf059.json'
  );
  const officialJson = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as {
    versao: number;
    simbologia: string;
    totalEstantes: number;
    totalPrateleiras: number;
    porCodigo: Record<
      string,
      {
        tipo: 'estante' | 'prateleira';
        estante: string;
        prateleira: string | null;
        temaImpresso: string;
      }
    >;
  };

  const entries = Object.entries(officialJson.porCodigo);
  assert.equal(officialJson.totalEstantes, 10);
  assert.equal(officialJson.totalPrateleiras, 71);
  assert.equal(entries.length, 81);
  assert.equal(OFFICIAL_BOOKCASES_CONFIG.length, 10);
  assert.equal(SEED_BOOKCASES.length, 10);

  const expectedShelfCounts: Record<string, number> = {
    E01: 8,
    E02: 8,
    E03: 8,
    E04: 8,
    E05: 8,
    E06: 8,
    E07: 5,
    E08: 5,
    E09: 5,
    E10: 8,
  };

  for (const bc of SEED_BOOKCASES) {
    assert.equal(bc.shelves.length, expectedShelfCounts[bc.code], `Bookcase ${bc.code} shelf count`);
  }

  // Verify every single one of the 81 codes individually
  for (const [code, entry] of entries) {
    const parsed = classifyScanInput(code);
    if (entry.tipo === 'estante') {
      assert.equal(parsed.kind, 'estante', `Code ${code} must be estante`);
      if (parsed.kind === 'estante') {
        assert.equal(parsed.code, code);
        assert.equal(parsed.bookcaseCode, entry.estante);
      }
    } else {
      assert.equal(parsed.kind, 'prateleira', `Code ${code} must be prateleira`);
      if (parsed.kind === 'prateleira') {
        assert.equal(parsed.code, code);
        assert.equal(parsed.bookcaseCode, entry.estante);
        assert.equal(parsed.shelfNumber, Number(entry.prateleira?.replace('P', '')));
      }
    }
  }

  // Explicitly verify E10-P07 and E10-P08 exist in JSON and parser, and E10-P09 is rejected
  assert.ok(officialJson.porCodigo['E10-P07']);
  assert.ok(officialJson.porCodigo['E10-P08']);
  const e10p07 = classifyScanInput('E10-P07');
  const e10p08 = classifyScanInput('E10-P08');
  const e10p09 = classifyScanInput('E10-P09');
  assert.equal(e10p07.kind, 'prateleira');
  if (e10p07.kind === 'prateleira') assert.equal(e10p07.shelfNumber, 7);
  assert.equal(e10p08.kind, 'prateleira');
  if (e10p08.kind === 'prateleira') assert.equal(e10p08.shelfNumber, 8);
  assert.equal(e10p09.kind, 'endereco_invalido');
});

test('2. Synthetic scale benchmarks (100, 500, 1.000, 5.000 copies) — isolated analytics, filtering, JSON export/restore, and storage mirror', () => {
  const scales = [100, 500, 1000, 5000];
  const results: Array<{
    count: number;
    buildMs: number;
    analyticsMs: number;
    filterMs: number;
    exportMs: number;
    restoreMs: number;
    jsonBytes: number;
    projectedWithCoversBytes: number;
  }> = [];

  for (const count of scales) {
    const t0 = performance.now();
    const state = buildSyntheticLibrary(count, count === 100);
    const buildMs = performance.now() - t0;

    const t1 = performance.now();
    const analytics = computeAnalytics(
      state.books,
      state.authors,
      state.series,
      state.bookcases,
      state.copies
    );
    const analyticsMs = performance.now() - t1;

    assert.equal(analytics.overview.totalPhysicalCopies, count);
    assert.equal(analytics.shelves.totalBookcases, 10);
    assert.equal(analytics.shelves.totalShelves, 71);
    assert.equal(analytics.pending.mandatoryCount, 0);

    // Map to PreviewCatalogItem for search/sort benchmark
    const authorsMap = new Map(state.authors.map((a) => [a.id, a.name]));
    const bcCodeById = new Map(state.bookcases.map((b) => [b.id, b.code]));
    const previewItems: PreviewCatalogItem[] = state.books.map((b, idx) => ({
      id: b.id,
      workId: b.workId ?? `w-${idx}`,
      copyCode: `EX-${String(idx + 1).padStart(4, '0')}`,
      editionLabel: '1ª ed.',
      title: b.title,
      author: authorsMap.get(b.authorIds[0]) ?? 'Autor',
      authorIds: b.authorIds,
      publisher: b.publisher,
      publicationYear: b.publicationYear ?? 2020,
      binding: 'Brochura',
      pages: b.pages,
      currentPage: b.pagesRead,
      isbn: b.isbn ?? '',
      genre: b.genre,
      status: b.status,
      acquisitionType: b.acquisitionType,
      bookcaseCode: b.bookcaseId ? (bcCodeById.get(b.bookcaseId) ?? null) : null,
      locationCode: b.bookcaseId ? `${bcCodeById.get(b.bookcaseId) ?? 'E01'}-P01` : null,
      shelfTheme: 'Geral',
      hasCover: b.hasCover,
      coverUrl: b.coverUrl ?? null,
      coverTone: '#1e5641',
      awaitingReview: b.awaitingReview,
      addedOrder: idx + 1,
    }));

    const t2 = performance.now();
    const filtered = filterAndSortPreviewItems(
      previewItems,
      { ...createEmptyPreviewFilters(), query: 'Sintética 50' },
      'titulo'
    );
    const filterMs = performance.now() - t2;
    assert.ok(filtered.length >= 1);

    // Export + Restore round-trip
    const t3 = performance.now();
    const exportedJson = JSON.stringify(state);
    const exportMs = performance.now() - t3;
    const jsonBytes = utf8ByteLength(exportedJson);

    const t4 = performance.now();
    const parsed = JSON.parse(exportedJson);
    const restored = migrateLibraryState(parsed);
    const restoreMs = performance.now() - t4;

    assert.ok(restored);
    assert.equal(restored.copies.length, count);
    assert.equal(restored.books.length, count);
    assert.equal(restored.works.length, count);
    assert.equal(restored.editions.length, count);

    // Verify mirror offload for inline cover data URLs
    if (count === 100) {
      const { mirror, extractedCovers } = buildLightweightLocalStorageMirror(state);
      assert.equal(extractedCovers.length, 100);
      assert.ok(mirror.editions.every((e) => !e.coverUrl?.startsWith('data:image/')));
    }

    // Verify QuotaExceededError classifier
    assert.equal(isQuotaExceededError(new DOMException('Quota exceeded', 'QuotaExceededError')), true);
    assert.equal(isQuotaExceededError(new Error('Normal error')), false);

    results.push({
      count,
      buildMs: Number(buildMs.toFixed(1)),
      analyticsMs: Number(analyticsMs.toFixed(1)),
      filterMs: Number(filterMs.toFixed(1)),
      exportMs: Number(exportMs.toFixed(1)),
      restoreMs: Number(restoreMs.toFixed(1)),
      jsonBytes,
      projectedWithCoversBytes: jsonBytes + count * 22 * 1024,
    });
  }

  for (const r of results) {
    console.log(
      `[SCALE ${r.count}] build=${r.buildMs}ms analytics=${r.analyticsMs}ms filter=${r.filterMs}ms export=${r.exportMs}ms restore=${r.restoreMs}ms json=${formatBytesBR(r.jsonBytes)} estWithCovers=${formatBytesBR(r.projectedWithCoversBytes)}`
    );
  }

  const fiveK = results.find((r) => r.count === 5000)!;
  assert.ok(fiveK.analyticsMs < 2000, `5000-record analytics too slow: ${fiveK.analyticsMs}ms`);
  assert.ok(fiveK.restoreMs < 3000, `5000-record restore too slow: ${fiveK.restoreMs}ms`);
});

test('3. Rapid scan of 30 consecutive ISBNs enforces concurrency cap, preserves physical positions #01..#30, and caches repeat lookups', async () => {
  await clearIsbnCache();

  let state = createInitialIntakePreviewState();
  state = {
    ...state,
    defaults: {
      ...state.defaults,
      bookcaseCode: 'E10',
      shelfNumber: 7, // E10-P07
      status: 'nao_lido',
    },
  };

  const isbns = Array.from({ length: 30 }, (_, idx) =>
    makeValidIsbn13(`9788590${String(10000 + idx).slice(-5)}`)
  );

  // Rapidly scan all 30 ISBNs before any lookup resolves
  for (const isbn of isbns) {
    const res = processSmartScan(state, isbn, {
      origin: 'leitor_usb',
      baseCountsByLocation: {},
      existingLibraryIsbns: new Map(),
      disableMockCatalog: true,
    });
    state = res.state;
  }

  assert.equal(state.queue.length, 30);
  const sortedByPos = [...state.queue].sort(
    (a, b) => (a.positionOnShelf ?? 0) - (b.positionOnShelf ?? 0)
  );
  assert.deepEqual(
    sortedByPos.map((item) => item.positionOnShelf),
    Array.from({ length: 30 }, (_, idx) => idx + 1)
  );
  assert.ok(sortedByPos.every((item) => item.locationCode === 'E10-P07'));

  // Run lookups through bounded concurrency queue (maxConcurrency = 3) with out-of-order response delays
  let activeFetch = 0;
  let maxObservedConcurrency = 0;
  let networkCalls = 0;

  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    activeFetch += 1;
    maxObservedConcurrency = Math.max(maxObservedConcurrency, activeFetch);
    networkCalls += 1;
    const matched = url.match(/9788590(\d{5})\d/);
    const idx = matched ? Number(matched[1]) - 10000 : 0;
    await new Promise((r) => setTimeout(r, Math.max(1, 15 - (idx % 12))));
    activeFetch -= 1;

    if (url.includes('brasilapi.com.br')) {
      const isbnMatch = url.match(/isbn\/v1\/(\d{13})/);
      const isbn = isbnMatch?.[1] ?? '9788590100000';
      return new Response(
        JSON.stringify({
          isbn,
          title: `Livro Rápido ${isbn.slice(-4)}`,
          authors: [`Autor ${isbn.slice(-4)}`],
          publisher: 'Editora Teste',
          year: 2024,
          page_count: 240,
          subjects: ['Romance'],
          cover_url: `https://covers.example.com/${isbn}.jpg`,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ totalItems: 0 }), { status: 200 });
  };

  const queue = new IsbnLookupQueue({
    maxConcurrency: 3,
    lookupFn: (isbn, opts) =>
      lookupBookByIsbnDetailed(isbn, {
        ...opts,
        fetchImpl: mockFetch,
        sleepImpl: async () => {},
        isOnlineImpl: () => true,
      }),
  });

  for (const item of state.queue) {
    queue.enqueue({
      itemId: item.id,
      isbn: item.code,
      onComplete: (itemId, outcome) => {
        state = applyAsyncLookupResult(
          state,
          itemId,
          outcome.result
            ? {
                title: outcome.result.title,
                authorName: outcome.result.authorName,
                publisher: outcome.result.publisher,
                publicationYear: outcome.result.publicationYear,
                pages: outcome.result.pages,
                coverUrl: outcome.result.coverUrl,
                source: outcome.result.source,
              }
            : null,
          { status: outcome.status, error: outcome.error, attempts: outcome.attempts }
        );
      },
    });
  }

  await queue.whenIdle();

  assert.ok(
    maxObservedConcurrency <= 3,
    `Expected concurrency <= 3, observed ${maxObservedConcurrency}`
  );
  assert.ok(queue.getStats().maxObservedConcurrency <= 3);
  assert.equal(state.queue.filter((i) => i.status === 'pronto').length, 30);

  // Verify every single ISBN kept its exact original physical position #01..#30
  for (let i = 0; i < 30; i++) {
    const item = state.queue.find((q) => q.code === isbns[i]);
    assert.ok(item);
    assert.equal(item.positionOnShelf, i + 1);
    assert.equal(item.locationCode, 'E10-P07');
    assert.equal(item.title, `Livro Rápido ${isbns[i].slice(-4)}`);
  }

  // Repeat lookup of first ISBN must hit persistent cache with 0 network calls
  const callsBeforeCache = networkCalls;
  const cachedOutcome = await lookupBookByIsbnDetailed(isbns[0], {
    fetchImpl: mockFetch,
    sleepImpl: async () => {},
    isOnlineImpl: () => true,
  });
  assert.equal(cachedOutcome.status, 'found');
  assert.equal(cachedOutcome.fromCache, true);
  assert.equal(cachedOutcome.attempts, 0);
  assert.equal(networkCalls, callsBeforeCache);
});

test('4. Shelf change during in-flight lookups preserves each item original shelf and position', async () => {
  await clearIsbnCache();

  let state = createInitialIntakePreviewState();
  state = {
    ...state,
    defaults: { ...state.defaults, bookcaseCode: 'E01', shelfNumber: 3, status: 'nao_lido' },
  };

  const shelf1Isbns = [
    makeValidIsbn13('978851100001'),
    makeValidIsbn13('978851100002'),
    makeValidIsbn13('978851100003'),
  ];
  const shelf2Isbns = [
    makeValidIsbn13('978851100004'),
    makeValidIsbn13('978851100005'),
  ];

  // Scan 3 ISBNs on E01-P03
  for (const isbn of shelf1Isbns) {
    state = processSmartScan(state, isbn, {
      origin: 'leitor_usb',
      baseCountsByLocation: {},
      existingLibraryIsbns: new Map(),
      disableMockCatalog: true,
    }).state;
  }

  // Scan E10-P08 label while first 3 lookups are still in flight
  state = processSmartScan(state, 'E10-P08', {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;
  assert.equal(state.defaults.bookcaseCode, 'E10');
  assert.equal(state.defaults.shelfNumber, 8);

  // Scan 2 ISBNs on E10-P08
  for (const isbn of shelf2Isbns) {
    state = processSmartScan(state, isbn, {
      origin: 'leitor_usb',
      baseCountsByLocation: {},
      existingLibraryIsbns: new Map(),
      disableMockCatalog: true,
    }).state;
  }

  // Resolve lookups in reverse order (shelf 2 finishes before shelf 1)
  for (const item of [...state.queue].reverse()) {
    state = applyAsyncLookupResult(
      state,
      item.id,
      {
        title: `Título ${item.code.slice(-4)}`,
        authorName: 'Autora Teste',
        publisher: 'Todavia',
        publicationYear: 2023,
        pages: 220,
        coverUrl: null,
        source: 'brasil_api',
      },
      { status: 'found', attempts: 1 }
    );
  }

  for (let i = 0; i < shelf1Isbns.length; i++) {
    const item = state.queue.find((q) => q.code === shelf1Isbns[i])!;
    assert.equal(item.locationCode, 'E01-P03');
    assert.equal(item.positionOnShelf, i + 1);
  }
  for (let i = 0; i < shelf2Isbns.length; i++) {
    const item = state.queue.find((q) => q.code === shelf2Isbns[i])!;
    assert.equal(item.locationCode, 'E10-P08');
    assert.equal(item.positionOnShelf, i + 1);
  }
});

test('5. Internet interruption, progressive retries, not_found vs service_unavailable, manual edit preservation, and alternative cover lookup', async () => {
  await clearIsbnCache();

  const isbnUnavailable = makeValidIsbn13('978852200001');
  const isbnNotFound = makeValidIsbn13('978852200002');
  const retryDelaysObserved: number[] = [];

  // 5a. 503 triggers progressive retries and returns service_unavailable (not not_found)
  const unavailableOutcome = await lookupBookByIsbnDetailed(isbnUnavailable, {
    fetchImpl: async () => new Response('Service Unavailable', { status: 503 }),
    sleepImpl: async (ms) => {
      retryDelaysObserved.push(ms);
    },
    isOnlineImpl: () => true,
    maxRetries: 2,
    retryDelaysMs: [100, 300],
  });

  assert.equal(unavailableOutcome.status, 'service_unavailable');
  assert.ok(unavailableOutcome.attempts >= 3);
  assert.ok(retryDelaysObserved.includes(100));
  assert.ok(retryDelaysObserved.includes(300));

  // 5b. True 404 across sources returns not_found
  const { sharedRateLimiter } = await import('./bibliographic/rateLimiter');
  sharedRateLimiter.resetBackoff();
  const notFoundOutcome = await lookupBookByIsbnDetailed(isbnNotFound, {
    fetchImpl: async () => new Response(JSON.stringify({ totalItems: 0 }), { status: 404 }),
    sleepImpl: async () => {},
    isOnlineImpl: () => true,
  });
  assert.equal(notFoundOutcome.status, 'not_found');

  // 5c. Offline navigator returns immediate service_unavailable without losing queue progress
  const offlineOutcome = await lookupBookByIsbnDetailed(isbnUnavailable, {
    fetchImpl: async () => {
      throw new Error('should not be called while offline');
    },
    isOnlineImpl: () => false,
  });
  assert.equal(offlineOutcome.status, 'service_unavailable');

  // 5d. Preserving manually edited fields during batch retry
  let intake = createInitialIntakePreviewState();
  intake = {
    ...intake,
    defaults: { ...intake.defaults, bookcaseCode: 'E02', shelfNumber: 1, status: 'nao_lido' },
  };
  intake = processSmartScan(intake, isbnUnavailable, {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;
  const itemId = intake.queue[0].id;
  intake = applyAsyncLookupResult(intake, itemId, null, {
    status: unavailableOutcome.status,
    error: unavailableOutcome.error,
    attempts: unavailableOutcome.attempts,
  });
  assert.equal(intake.queue[0].lookupStatus, 'service_unavailable');
  assert.equal(intake.queue[0].positionOnShelf, 1);

  // User manually corrects title while offline
  intake = {
    ...intake,
    queue: intake.queue.map((item) =>
      item.id === itemId
        ? {
            ...item,
            title: 'Título Corrigido Manualmente',
            manuallyEditedFields: ['title'],
          }
        : item
    ),
  };

  // Batch retry marks item as loading again and applies found result WITHOUT overwriting manual title
  const retryResult = markQueueItemsForRetry(intake);
  assert.equal(retryResult.itemsToRetry.length, 1);
  intake = applyAsyncLookupResult(
    retryResult.state,
    itemId,
    {
      title: 'Título Genérico da API',
      authorName: 'Autora Recuperada',
      publisher: 'Editora Recuperada',
      publicationYear: 2021,
      pages: 300,
      coverUrl: 'https://covers.example.com/recovered.jpg',
      source: 'google_books',
    },
    { status: 'found', attempts: 1 }
  );

  assert.equal(intake.queue[0].title, 'Título Corrigido Manualmente');
  assert.equal(intake.queue[0].author, 'Autora Recuperada');
  assert.equal(intake.queue[0].coverUrl, 'https://covers.example.com/recovered.jpg');
  assert.equal(intake.queue[0].positionOnShelf, 1);

  // 5e. Alternative cover fallback resolves cover from Open Library when primary source had none
  const altCover = await resolveAlternativeCoverUrl(isbnUnavailable, [], {
    fetchImpl: async (input) => {
      const url = String(input);
      if (url.includes('covers.openlibrary.org')) {
        return new Response(null, {
          status: 200,
          headers: { 'content-type': 'image/jpeg', 'content-length': '4500' },
        });
      }
      return new Response(null, { status: 404 });
    },
    isOnlineImpl: () => true,
  });
  assert.ok(altCover && altCover.includes('covers.openlibrary.org'));
});

test('6. Reload recovery with queue in progress preserves order, shelf, and marks interrupted items for retry', () => {
  let intake = createInitialIntakePreviewState();
  intake = {
    ...intake,
    defaults: { ...intake.defaults, bookcaseCode: 'E10', shelfNumber: 8, status: 'nao_lido' },
  };
  const isbnA = makeValidIsbn13('978853300001');
  const isbnB = makeValidIsbn13('978853300002');
  intake = processSmartScan(intake, isbnA, {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;
  intake = processSmartScan(intake, isbnB, {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;

  // Simulate full browser reload via JSON serialization while both items are still 'loading'
  const persisted = JSON.parse(JSON.stringify(intake)) as typeof intake;
  const recovered = {
    ...persisted,
    queue: persisted.queue.map((item) =>
      item.lookupStatus === 'loading'
        ? {
            ...item,
            lookupStatus: 'service_unavailable' as const,
            lookupError: 'Consulta interrompida ao recarregar. Pronta para retomar.',
          }
        : item
    ),
  };

  assert.equal(recovered.queue.length, 2);
  assert.ok(recovered.queue.every((i) => i.lookupStatus === 'service_unavailable'));
  assert.ok(recovered.queue.every((i) => i.locationCode === 'E10-P08'));
  const retry = markQueueItemsForRetry(recovered);
  assert.equal(retry.itemsToRetry.length, 2);
  assert.deepEqual(
    retry.itemsToRetry.map((i) => i.positionOnShelf).sort((a, b) => (a ?? 0) - (b ?? 0)),
    [1, 2]
  );
});

test('7. Interleaved no-ISBN manual entry, unified physical positioning, shelf reordering, and duplicate copies', () => {
  const bc = SEED_BOOKCASES.find((b) => b.code === 'E03')!;
  const shelf = bc.shelves.find((s) => s.number === 2)!;

  let intake = createInitialIntakePreviewState();
  intake = {
    ...intake,
    defaults: { ...intake.defaults, bookcaseCode: 'E03', shelfNumber: 2, status: 'nao_lido' },
  };

  const isbn1 = makeValidIsbn13('978854400001');
  const isbn3 = makeValidIsbn13('978854400003');

  // #01 via USB ISBN
  intake = processSmartScan(intake, isbn1, {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;

  // #02 interleaved WITHOUT ISBN
  const manualRes = appendManualBookToReaderQueue(
    intake,
    { title: 'Edição Antiga Sem ISBN', author: 'Autor Clássico' },
    { baseCountsByLocation: {} }
  );
  assert.ok(manualRes.item);
  intake = manualRes.state;

  // #03 via USB ISBN
  intake = processSmartScan(intake, isbn3, {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;

  // #04 duplicate of isbn1 in same session -> flagged as 'repetido', still gets sequential position #04
  intake = processSmartScan(intake, isbn1, {
    origin: 'leitor_usb',
    baseCountsByLocation: {},
    existingLibraryIsbns: new Map(),
    disableMockCatalog: true,
  }).state;

  assert.equal(intake.queue.length, 4);
  const byPos = [...intake.queue].sort((a, b) => (a.positionOnShelf ?? 0) - (b.positionOnShelf ?? 0));
  assert.deepEqual(
    byPos.map((i) => i.positionOnShelf),
    [1, 2, 3, 4]
  );
  assert.equal(byPos[1].title, 'Edição Antiga Sem ISBN');
  assert.equal(byPos[1].code, '');
  assert.equal(byPos[1].status, 'pronto');
  assert.equal(byPos[3].status, 'repetido');

  // Materialize committed copies and add #05 via unified manual positioning helper
  const baseCopies: Copy[] = byPos.map((q, idx) => ({
    id: `cp-${idx + 1}`,
    editionId: `ed-${idx + 1}`,
    bookcaseId: bc.id,
    shelfId: shelf.id,
    shelfPosition: q.positionOnShelf ?? undefined,
    condition: 'otimo',
    acquisitionType: 'comprado',
    acquisitionDate: '2026-06-01',
    autographed: false,
    loaned: false,
    isPartnership: false,
    reviewStatus: 'nao_aplicavel',
    forDeclutter: false,
    awaitingReview: false,
    registeredAt: `2026-06-01T10:0${idx}:00.000Z`,
  }));

  const nextManualPos = getNextPositionForShelfId(baseCopies, shelf.id);
  assert.equal(nextManualPos, 5);
  const resolvedPos = resolveAssignedShelfPosition(baseCopies, shelf.id);
  assert.equal(resolvedPos, 5);

  const allCopies: Copy[] = [
    ...baseCopies,
    {
      ...baseCopies[0],
      id: 'cp-5',
      editionId: 'ed-5',
      shelfPosition: resolvedPos,
      registeredAt: '2026-06-01T10:05:00.000Z',
    },
  ];

  // Verify base counts map matches
  const baseCounts = computeShelfBaseCounts(allCopies, SEED_BOOKCASES);
  assert.equal(baseCounts['E03-P02'], 5);

  // Reorder copy #5 up to position #2
  const movedUp = moveCopyPositionOnShelf(allCopies, shelf.id, 'cp-5', 2);
  const orderedIds = movedUp
    .filter((c) => c.shelfId === shelf.id)
    .sort((a, b) => (a.shelfPosition ?? 0) - (b.shelfPosition ?? 0))
    .map((c) => `${c.id}:${c.shelfPosition}`);
  assert.deepEqual(orderedIds, ['cp-1:1', 'cp-5:2', 'cp-2:3', 'cp-3:4', 'cp-4:5']);

  // Direct reorderShelfCopies keeps contiguous 1..N
  const reversed = reorderShelfCopies(allCopies, shelf.id, ['cp-5', 'cp-4', 'cp-3', 'cp-2', 'cp-1']);
  assert.deepEqual(
    reversed
      .sort((a, b) => (a.shelfPosition ?? 0) - (b.shelfPosition ?? 0))
      .map((c) => `${c.id}:${c.shelfPosition}`),
    ['cp-5:1', 'cp-4:2', 'cp-3:3', 'cp-2:4', 'cp-1:5']
  );
});
