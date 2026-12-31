import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeArcoOverview,
  computeBookConnections,
  computeDiscoveryPaths,
  getLegacyContentsSummary,
} from './explore';
import { migrateLibraryState } from '../data/repository';
import {
  DEFAULT_ARCO_CATEGORIES,
  SEED_AUTHORS,
  SEED_BOOKCASES,
  SEED_BOOKS,
  SEED_SERIES,
  createSeedState,
} from '../data/seed';

const authorsById = new Map(SEED_AUTHORS.map((a) => [a.id, a]));
const seriesById = new Map(SEED_SERIES.map((s) => [s.id, s]));

test('computeBookConnections returns weighted real connections and respects axis filter', () => {
  const seedBook = SEED_BOOKS.find((b) => b.id === 'bk-01')!;
  assert.ok(seedBook);

  const allConnections = computeBookConnections(seedBook, SEED_BOOKS, authorsById, seriesById, 'todos', 10);
  assert.ok(allConnections.length > 0);
  assert.ok(allConnections.every((c) => c.book.id !== seedBook.id));
  assert.ok(allConnections.every((c) => c.score > 0 && c.reasons.length > 0));
  for (let i = 1; i < allConnections.length; i += 1) {
    assert.ok(allConnections[i - 1].score >= allConnections[i].score);
  }

  const themeOnly = computeBookConnections(seedBook, SEED_BOOKS, authorsById, seriesById, 'tematica', 10);
  for (const conn of themeOnly) {
    assert.ok(conn.reasons.every((r) => r.axis === 'tematica'));
  }
});

test('computeDiscoveryPaths returns structured paths and honors filters', () => {
  const paths = computeDiscoveryPaths(SEED_BOOKS, authorsById, SEED_SERIES, {
    status: 'todos',
    genre: '',
    continent: '',
    bookcaseId: '',
  });
  assert.equal(paths.length, 5);
  assert.ok(paths.some((p) => p.books.length > 0));

  const filtered = computeDiscoveryPaths(SEED_BOOKS, authorsById, SEED_SERIES, {
    status: 'nao_lido',
    genre: '',
    continent: 'África',
    bookcaseId: '',
  });
  for (const path of filtered) {
    for (const book of path.books) {
      assert.equal(book.status, 'nao_lido');
      const continents = book.authorIds.map((id) => authorsById.get(id)?.continent);
      assert.ok(continents.includes('África'));
    }
  }
});

test('computeArcoOverview classifies books by manual arcoCode and rules without duplication', () => {
  const modified = SEED_BOOKS.map((b, idx) =>
    idx === 0 ? { ...b, arcoCode: 'A4' } : b
  );
  const overview = computeArcoOverview(modified, authorsById, DEFAULT_ARCO_CATEGORIES);

  assert.equal(overview.manualCount, 1);
  assert.ok(overview.classifiedCount > 0);
  assert.equal(overview.classifiedCount + overview.unclassifiedBooks.length, modified.length);
  assert.ok(overview.coveragePct > 0 && overview.coveragePct <= 100);

  const a4 = overview.results.find((r) => r.category.code === 'A4');
  assert.ok(a4);
  assert.equal(a4.manualBooks.length, 1);
  assert.equal(a4.manualBooks[0].id, modified[0].id);
});

test('migrateLibraryState preserves legacy conteudos records and all existing collections', () => {
  const legacyRaw = {
    version: 1,
    revision: 7,
    updatedAt: '2026-06-01T12:00:00Z',
    books: SEED_BOOKS,
    authors: SEED_AUTHORS,
    series: SEED_SERIES,
    bookcases: SEED_BOOKCASES,
    settings: {
      ownerName: 'Anne',
      ownerHandle: 'anneresenhas@gmail.com',
      theme: 'dark',
      yearlyReadingGoal: 40,
      defaultBookCapacityPerShelf: 16,
    },
    conteudos: [
      { id: 'c-1', titulo: 'Pauta de julho', status: 'rascunho' },
      { id: 'c-2', titulo: 'Resenha Editora Todavia', status: 'publicada' },
    ],
  };

  const migrated = migrateLibraryState(legacyRaw);
  assert.ok(migrated);
  assert.equal(migrated.books.length, SEED_BOOKS.length);
  assert.equal(migrated.bookcases.length, 10);
  assert.equal(
    migrated.bookcases.reduce((acc, bc) => acc + bc.shelves.length, 0),
    71
  );
  assert.equal(migrated.settings.theme, 'dark');
  assert.equal(migrated.legacyContents?.length, 2);
  assert.equal(migrated.legacyContents?.[0].source, 'conteudos');
  assert.deepEqual(migrated.legacyContents?.[0].data.titulo, 'Pauta de julho');
  assert.ok(Array.isArray(migrated.arcoCategories) && migrated.arcoCategories.length >= 4);

  const summary = getLegacyContentsSummary(migrated);
  assert.equal(summary.archivedRecordsCount, 2);
  assert.ok(summary.booksWithEditorialDataCount > 0);
  assert.equal(
    summary.totalPreservedCount,
    summary.archivedRecordsCount + summary.booksWithEditorialDataCount
  );
});

test('createSeedState stays valid with 10 bookcases, 71 shelves, and ARCO categories', () => {
  const seed = createSeedState();
  assert.equal(seed.bookcases.length, 10);
  assert.equal(
    seed.bookcases.reduce((acc, bc) => acc + bc.shelves.length, 0),
    71
  );
  assert.ok((seed.arcoCategories?.length ?? 0) >= 4);
  assert.deepEqual(seed.legacyContents, []);
});
