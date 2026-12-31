import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_AUTHORS, SEED_BOOKS, createSeedState } from '../data/seed';
import { migrateLibraryState } from '../data/repository';
import {
  CURRENT_SCHEMA_VERSION,
  findEditionByIsbn,
  getWorkAggregate,
  materializeBooksFromEntities,
  migrateFlatBooksToRelational,
  normalizeAuthor,
  splitIsbn,
} from './dataModel';
import { parseBulkCsv } from './analytics';
import { Author, Edition, ReadingRecord } from '../types/library';

test('migrateFlatBooksToRelational preserves all physical copies and groups shared works/ISBNs', () => {
  const result = migrateFlatBooksToRelational(SEED_BOOKS, SEED_AUTHORS);

  assert.equal(result.copies.length, SEED_BOOKS.length);
  assert.equal(result.readingRecords.length, SEED_BOOKS.length);
  assert.equal(result.authors.length, SEED_AUTHORS.length);
  assert.ok(result.works.length > 0 && result.works.length <= SEED_BOOKS.length);
  assert.ok(result.editions.length > 0 && result.editions.length <= SEED_BOOKS.length);

  // Every copy ID matches the original book ID
  const copyIds = new Set(result.copies.map((c) => c.id));
  for (const book of SEED_BOOKS) {
    assert.ok(copyIds.has(book.id), `Missing copy for book ${book.id}`);
  }
});

test('round-trip migration and materialization preserves key catalog fields', () => {
  const result = migrateFlatBooksToRelational(SEED_BOOKS, SEED_AUTHORS);
  const materialized = materializeBooksFromEntities(result);

  assert.equal(materialized.length, SEED_BOOKS.length);
  const byId = new Map(materialized.map((b) => [b.id, b]));

  for (const original of SEED_BOOKS) {
    const projected = byId.get(original.id);
    assert.ok(projected, `Missing projected book ${original.id}`);
    assert.equal(projected.title, original.title);
    assert.equal(projected.status, original.status);
    assert.equal(projected.bookcaseId, original.bookcaseId);
    assert.equal(projected.shelfId, original.shelfId);
    assert.equal(projected.isPartnership, original.isPartnership);
    assert.equal(projected.reviewStatus, original.reviewStatus);
    assert.ok(projected.workId);
    assert.ok(projected.editionId);
    assert.ok(projected.copyId);
  }
});

test('normalizeAuthor synchronizes multi-value nationalities and self-declared identities', () => {
  const author: Author = {
    id: 'aut-multi',
    name: 'Autora Exemplo',
    gender: 'desconhecido',
    ethnicIdentity: 'desconhecido',
    nationality: 'Desconhecido',
    continent: 'América do Sul',
    originalLanguage: 'Desconhecido',
    nationalities: ['Brasil', 'Portugal'],
    writingLanguages: ['Português', 'Inglês'],
    genderIdentities: ['feminino', 'nao_binario'],
    ethnicIdentities: ['negra', 'indigena'],
    pseudonyms: ['P. Exemplo'],
    externalIds: { wikidata: 'Q12345' },
  };

  const normalized = normalizeAuthor(author);
  assert.equal(normalized.nationality, 'Brasil');
  assert.deepEqual(normalized.nationalities, ['Brasil', 'Portugal']);
  assert.equal(normalized.originalLanguage, 'Português');
  assert.deepEqual(normalized.writingLanguages, ['Português', 'Inglês']);
  assert.equal(normalized.gender, 'feminino');
  assert.deepEqual(normalized.genderIdentities, ['feminino', 'nao_binario']);
  assert.equal(normalized.ethnicIdentity, 'negra');
  assert.deepEqual(normalized.ethnicIdentities, ['negra', 'indigena']);
  assert.deepEqual(normalized.pseudonyms, ['P. Exemplo']);
  assert.equal(normalized.externalIds?.wikidata, 'Q12345');
});

test('splitIsbn and findEditionByIsbn match ISBN-10 and ISBN-13 editions accurately', () => {
  assert.deepEqual(splitIsbn('85-359-1406-1'), { isbn10: '8535914061' });
  assert.deepEqual(splitIsbn('978-85-359-1406-1'), { isbn13: '9788535914061' });

  const editions: Edition[] = [
    {
      id: 'ed-1',
      workId: 'wrk-1',
      isbn10: '8535914061',
      isbn13: '9788535914061',
      publisher: 'Companhia das Letras',
      publicationYear: 2009,
      translators: [],
      illustrators: [],
      language: 'Português',
      pages: 280,
      format: 'impresso',
      bindingType: 'brochura',
      coverTone: '#1e5641',
      hasCover: true,
    },
  ];

  assert.equal(findEditionByIsbn(editions, '9788535914061')?.id, 'ed-1');
  assert.equal(findEditionByIsbn(editions, '85-359-1406-1')?.id, 'ed-1');
  assert.equal(findEditionByIsbn(editions, '9780000000000'), undefined);
});

test('getWorkAggregate supports multiple editions, copies, and reading records per work', () => {
  const state = createSeedState();
  const sampleWork = state.works[0];
  const sampleEdition = state.editions.find((e) => e.workId === sampleWork.id)!;

  const extraCopy = {
    ...state.copies.find((c) => c.editionId === sampleEdition.id)!,
    id: 'cp-extra-test',
  };
  const extraReading: ReadingRecord = {
    id: 'read-reread-test',
    workId: sampleWork.id,
    editionId: sampleEdition.id,
    copyId: extraCopy.id,
    status: 'relendo',
    currentPage: 50,
    progressHistory: [{ date: '2026-12-01', page: 50 }],
    readingNumber: 2,
    experienceTags: ['releitura'],
  };

  const agg = getWorkAggregate(
    {
      ...state,
      copies: [...state.copies, extraCopy],
      readingRecords: [...state.readingRecords, extraReading],
    },
    sampleWork.id
  );

  assert.ok(agg);
  assert.ok(agg.editions[0].copies.length >= 2);
  assert.ok(agg.readingRecords.length >= 2);
  assert.equal(agg.readingRecords[0].readingNumber, 2);
});

test('migrateLibraryState upgrades v2 flat state to v3 and preserves legacyContents and backupMeta', () => {
  const legacyV2 = {
    version: 2,
    revision: 7,
    updatedAt: '2026-01-01T00:00:00.000Z',
    books: SEED_BOOKS.slice(0, 5),
    authors: SEED_AUTHORS,
    series: [],
    bookcases: [],
    settings: {
      ownerName: 'Anne',
      ownerHandle: 'anne@example.com',
      theme: 'light',
      yearlyReadingGoal: 24,
      defaultBookCapacityPerShelf: 16,
    },
    conteudos: [{ id: 'c1', titulo: 'Pauta preservada' }],
  };

  const backupMeta = {
    backupKey: 'acervo_backup_pre_migration_v2_test',
    fromVersion: 2,
    toVersion: CURRENT_SCHEMA_VERSION,
    createdAt: '2026-12-29T09:00:00.000Z',
    booksCount: 5,
    authorsCount: SEED_AUTHORS.length,
  };

  const migrated = migrateLibraryState(legacyV2, { backupMeta });
  assert.ok(migrated);
  assert.equal(migrated.version, CURRENT_SCHEMA_VERSION);
  assert.equal(migrated.copies.length, 5);
  assert.equal(migrated.legacyContents?.length, 1);
  assert.equal(migrated.schemaBackups?.[0].backupKey, backupMeta.backupKey);
});

test('parseBulkCsv detects duplicates by ISBN as well as workKey', () => {
  const existing = SEED_BOOKS.filter((b) => Boolean(b.isbn)).slice(0, 1);
  assert.equal(existing.length, 1);
  const existingBook = existing[0];

  const csv = [
    `Título Diferente; Outro Autor; ${existingBook.isbn}; Editora X; 2024; 200; Romance; Não lido; Comprado`,
    `Livro Totalmente Novo; Autora Nova; 9789999999991; Editora Y; 2025; 180; Romance; Não lido; Comprado`,
  ].join('\n');

  const parsed = parseBulkCsv(csv, existing);
  assert.equal(parsed[0].isDuplicate, true);
  assert.equal(parsed[1].isDuplicate, false);
});

test('soft-deleted copies are excluded from active books and returned by getTrashedBooks', async () => {
  const { getEntityCounts, getTrashedBooks } = await import('./dataModel');
  const { getViewBreadcrumb, NAV_GROUPS, FOOTER_NAV_ITEMS } = await import('./navigation');

  const state = createSeedState();
  const targetCopyId = state.copies[0].id;
  const deletedAt = '2026-12-29T10:00:00.000Z';

  const withTrash = {
    ...state,
    copies: state.copies.map((c) => (c.id === targetCopyId ? { ...c, deletedAt } : c)),
  };

  const activeBooks = materializeBooksFromEntities(withTrash);
  const trashed = getTrashedBooks(withTrash);
  const counts = getEntityCounts(withTrash);

  assert.equal(activeBooks.length, state.copies.length - 1);
  assert.equal(activeBooks.some((b) => b.id === targetCopyId), false);
  assert.equal(trashed.length, 1);
  assert.equal(trashed[0].book.id, targetCopyId);
  assert.equal(trashed[0].deletedAt, deletedAt);
  assert.equal(counts.copies, state.copies.length - 1);

  assert.deepEqual(
    NAV_GROUPS.map((g) => g.label),
    ['Organização', 'Experiência de leitura', 'Análises']
  );
  assert.deepEqual(
    FOOTER_NAV_ITEMS.map((i) => i.label),
    ['Lixeira', 'Configurações', 'Perfil']
  );
  assert.deepEqual(getViewBreadcrumb('biblioteca'), {
    parent: 'Organização',
    current: 'Biblioteca',
  });
  assert.deepEqual(getViewBreadcrumb('leituras'), {
    parent: 'Experiência de leitura',
    current: 'Leituras',
  });
  assert.deepEqual(getViewBreadcrumb('pendencias'), {
    parent: 'Análises',
    current: 'Pendências',
  });
  assert.deepEqual(getViewBreadcrumb('lixeira'), {
    parent: 'Acervo',
    current: 'Lixeira',
  });
});
