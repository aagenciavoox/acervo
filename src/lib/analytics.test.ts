import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWorkKey,
  computeAnalytics,
  filterBooksForDraw,
  isAuthorIncomplete,
  normalizeIsbn,
  parseBulkCsv,
} from './analytics';
import { SEED_AUTHORS, SEED_BOOKCASES, SEED_BOOKS, SEED_SERIES } from '../data/seed';

test('seed data contains exactly 10 bookcases and 71 shelves', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  assert.equal(analytics.shelves.totalBookcases, 10);
  assert.equal(analytics.shelves.totalShelves, 71);
  assert.equal(
    analytics.shelves.totalPlaced + analytics.shelves.unassignedBooks.length,
    SEED_BOOKS.length
  );
  assert.ok(analytics.shelves.availableSpace > 0);
});

test('overview counts physical copies separately from distinct works', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  assert.equal(analytics.overview.totalPhysicalCopies, SEED_BOOKS.length);
  // Torto Arado has 2 physical copies in the seed dataset
  assert.equal(analytics.overview.totalDistinctWorks, SEED_BOOKS.length - 1);
  assert.ok(analytics.overview.totalPages > 10000);
  assert.ok(analytics.overview.percentRead > 0 && analytics.overview.percentRead <= 100);
});

test('status counts sum cleanly to total physical copies', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  const sum = Object.values(analytics.status.counts).reduce((a, b) => a + b, 0);
  assert.equal(sum, SEED_BOOKS.length);
  assert.ok(analytics.status.counts.lido > 0);
  assert.ok(analytics.status.counts.nao_lido > 0);
  assert.ok(analytics.status.counts.lendo > 0);
  assert.ok(analytics.status.counts.relendo > 0);
  assert.ok(analytics.status.counts.pausado > 0);
  assert.ok(analytics.status.counts.abandonado > 0);
});

test('diversity tracks brazilian vs foreign, unknown info, and owned vs read authors', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  const bf = analytics.diversity.brazilianVsForeign;
  assert.equal(bf.brazilian + bf.foreign + bf.unknown, analytics.diversity.ownedVsReadAuthors.ownedCount);
  assert.ok(analytics.diversity.unknownInfoPct > 0);
  assert.equal(analytics.diversity.authorsWithIncompleteInfo.length, 2);
  assert.ok(analytics.diversity.ownedVsReadAuthors.readCount <= analytics.diversity.ownedVsReadAuthors.ownedCount);
});

test('series analysis classifies complete, incomplete, ongoing, and missing volumes', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  const napolitana = analytics.series.allSummaries.find((s) => s.series.id === 'ser-napolitana');
  assert.ok(napolitana);
  assert.equal(napolitana.isComplete, true);
  assert.equal(napolitana.missingVolumes.length, 0);
  assert.equal(napolitana.isStartedNotFinished, true); // 3/4 read

  const q84 = analytics.series.allSummaries.find((s) => s.series.id === 'ser-1q84');
  assert.ok(q84);
  assert.deepEqual(q84.missingVolumes, [2]);
  assert.equal(q84.isIncomplete, true);

  const bahia = analytics.series.allSummaries.find((s) => s.series.id === 'ser-bahia');
  assert.ok(bahia);
  assert.equal(bahia.isOngoing, true);
  assert.deepEqual(bahia.missingVolumes, [3]);
});

test('pending issues differentiate mandatory corrections, bibliographic gaps, and optional enrichment in single grouped rows', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  assert.equal(analytics.pending.missingCover.length, 2);
  assert.equal(analytics.pending.missingClassification.length, 2);
  assert.equal(analytics.pending.missingLocation.length, 3);
  assert.equal(analytics.pending.incompleteAuthors.length, 2);
  assert.equal(analytics.pending.possibleDuplicates.length, 1);
  assert.equal(analytics.pending.awaitingReview.length, 2);

  // Each copy appears at most once in groupedCopies
  const uniqueIds = new Set(analytics.pending.groupedCopies.map((row) => row.book.id));
  assert.equal(uniqueIds.size, analytics.pending.groupedCopies.length);

  // totalPendingItems reflects only mandatory corrections (never inflated by cover, dimensions, bio, or diversity)
  assert.equal(analytics.pending.totalPendingItems, analytics.pending.mandatoryCount);
  assert.ok(analytics.pending.mandatoryCount >= 3);
  assert.ok(analytics.pending.bibliographicCount >= 2);
  assert.ok(analytics.pending.optionalCount >= 2);

  // Book missing only cover, physical measurements, and author diversity must produce 0 mandatory pending items
  const cleanBook = {
    ...SEED_BOOKS[0],
    id: 'copy-clean-optional-only',
    title: 'Livro Completo Sem Capa',
    hasCover: false,
    coverUrl: undefined,
    awaitingReview: false,
    bookcaseId: SEED_BOOKCASES[0].id,
    shelfId: SEED_BOOKCASES[0].shelves[0].id,
    genre: 'Romance',
    publisher: 'Companhia das Letras',
    publicationYear: 2022,
    pages: 280,
    authorIds: ['aut-incomplete-bio'],
  };
  const incompleteAuthor = {
    id: 'aut-incomplete-bio',
    name: 'Autora Real',
    gender: 'desconhecido' as const,
    ethnicIdentity: 'desconhecido' as const,
    nationality: 'Desconhecido',
    continent: 'Desconhecido' as const,
    originalLanguage: 'Desconhecido',
  };
  const optionalOnly = computeAnalytics(
    [cleanBook],
    [incompleteAuthor],
    [],
    SEED_BOOKCASES,
    [
      {
        id: cleanBook.id,
        editionId: 'ed-clean',
        bookcaseId: cleanBook.bookcaseId,
        shelfId: cleanBook.shelfId,
        condition: 'otimo',
        acquisitionType: 'comprado',
        acquisitionDate: '2026-01-01',
        autographed: false,
        loaned: false,
        isPartnership: false,
        reviewStatus: 'nao_aplicavel',
        forDeclutter: false,
        awaitingReview: false,
        registeredAt: cleanBook.registeredAt,
        spineThicknessMm: undefined,
      },
    ]
  );
  assert.equal(optionalOnly.pending.mandatoryCount, 0);
  assert.equal(optionalOnly.pending.bibliographicCount, 0);
  assert.equal(optionalOnly.pending.totalPendingItems, 0);
  assert.equal(optionalOnly.pending.optionalRows.length, 1);
  assert.equal(optionalOnly.pending.optionalAuthors.length, 1);
});

test('acquisitions and content sections compute accurately', () => {
  const analytics = computeAnalytics(SEED_BOOKS, SEED_AUTHORS, SEED_SERIES, SEED_BOOKCASES);
  assert.equal(
    analytics.acquisitions.comprado + analytics.acquisitions.recebido + analytics.acquisitions.presente,
    SEED_BOOKS.length
  );
  assert.equal(analytics.acquisitions.duplicateExtrasCount, 1);
  assert.equal(analytics.acquisitions.declutterBooks.length, 2);
  assert.ok(analytics.content.receivedFromPublishers.length >= 5);
  assert.ok(analytics.content.pendingPartnershipReads.length >= 2);
  assert.ok(analytics.content.pendingReviews.length >= 3);
  assert.ok(analytics.content.reviewed.length >= 4);
  assert.ok(analytics.content.contentPotential.length >= 8);
});

test('random draw excludes declutter books and respects criteria', () => {
  const unreadShort = filterBooksForDraw(SEED_BOOKS, {
    unreadOnly: true,
    genre: '',
    maxPages: 250,
    partnershipOnly: false,
    bookcaseId: '',
    format: 'todos',
  });
  assert.ok(unreadShort.length > 0);
  for (const b of unreadShort) {
    assert.equal(b.status, 'nao_lido');
    assert.equal(b.forDeclutter, false);
    assert.ok(b.pages <= 250);
  }
});

test('bulk CSV parser handles semicolons, detects duplicates, and flags missing titles', () => {
  const raw = [
    'Torto Arado; Itamar Vieira Junior; 9788569809074; Todavia; 2019; 264; Romance; Lido; Comprado',
    'Vidas Secas; Graciliano Ramos; 978-85-359-2042-0; Record; 1938; 176; Romance; Não lido; Presente',
    '; Autor Sem Título; ; Editora; 2020; 100; Romance; Não lido; Comprado',
  ].join('\n');

  const rows = parseBulkCsv(raw, SEED_BOOKS);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].isDuplicate, true);
  assert.equal(rows[1].isDuplicate, false);
  assert.equal(rows[1].isbn, '9788535920420');
  assert.equal(rows[1].acquisitionType, 'presente');
  assert.ok(rows[2].error);
});

test('helper utilities normalize text, isbn, and author completeness', () => {
  assert.equal(normalizeIsbn('978-85-359-2042-0'), '9788535920420');
  assert.equal(buildWorkKey('Café & Água', 'João Guimarães'), 'cafe agua::joao guimaraes');
  assert.equal(
    isAuthorIncomplete({
      id: 'a',
      name: 'Teste',
      gender: 'desconhecido',
      ethnicIdentity: 'branca',
      nationality: 'Brasil',
      continent: 'América do Sul',
      originalLanguage: 'Português',
    }),
    true
  );
});
