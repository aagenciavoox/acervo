import {
  Author,
  AuthorGender,
  Book,
  Copy,
  Edition,
  EthnicIdentity,
  LibraryState,
  ReadingRecord,
  TrashedBookItem,
  Work,
} from '../types/library';
import { buildWorkKey, normalizeIsbn } from './analytics';

export const CURRENT_SCHEMA_VERSION = 3;
export const PRE_MIGRATION_BACKUP_PREFIX = 'acervo_backup_pre_migration_v';

export interface IsbnPair {
  isbn10?: string;
  isbn13?: string;
}

/**
 * Splits a raw ISBN string into normalized ISBN-10 and/or ISBN-13 slots.
 */
export function splitIsbn(raw?: string | null): IsbnPair {
  const clean = normalizeIsbn(raw ?? '');
  if (!clean) return {};
  if (clean.length === 10) return { isbn10: clean };
  if (clean.length === 13) return { isbn13: clean };
  if (clean.length > 10 && clean.startsWith('978')) {
    return { isbn13: clean };
  }
  return { isbn13: clean };
}

export function getEditionPrimaryIsbn(edition?: Pick<Edition, 'isbn10' | 'isbn13' | 'barcode'> | null): string | undefined {
  if (!edition) return undefined;
  return edition.isbn13 || edition.isbn10 || edition.barcode || undefined;
}

export function editionMatchesIsbn(
  edition: Pick<Edition, 'isbn10' | 'isbn13' | 'barcode'>,
  rawIsbn?: string | null
): boolean {
  const target = normalizeIsbn(rawIsbn ?? '');
  if (target.length < 10) return false;
  const e13 = normalizeIsbn(edition.isbn13 ?? '');
  const e10 = normalizeIsbn(edition.isbn10 ?? '');
  const bc = normalizeIsbn(edition.barcode ?? '');
  return (Boolean(e13) && e13 === target) || (Boolean(e10) && e10 === target) || (Boolean(bc) && bc === target);
}

export function findEditionByIsbn(
  editions: Edition[],
  rawIsbn?: string | null
): Edition | undefined {
  const target = normalizeIsbn(rawIsbn ?? '');
  if (target.length < 10) return undefined;
  return editions.find((ed) => editionMatchesIsbn(ed, target));
}

function uniqueStrings(values: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const trimmed = raw?.trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase('pt-BR');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function uniqueEnums<T extends string>(values: Array<T | undefined | null>): T[] {
  const seen = new Set<T>();
  const out: T[] = [];
  for (const val of values) {
    if (!val || seen.has(val)) continue;
    seen.add(val);
    out.push(val);
  }
  return out;
}

/**
 * Ensures an Author has normalized multi-value fields while keeping primary
 * scalar fields (`gender`, `ethnicIdentity`, `nationality`, `originalLanguage`)
 * strictly synchronized for backward compatibility with analytics and filters.
 */
export function normalizeAuthor(author: Author): Author {
  const nationalities = uniqueStrings(
    author.nationalities && author.nationalities.length > 0
      ? author.nationalities
      : author.nationality && author.nationality !== 'Desconhecido'
      ? [author.nationality]
      : []
  );
  const writingLanguages = uniqueStrings(
    author.writingLanguages && author.writingLanguages.length > 0
      ? author.writingLanguages
      : author.originalLanguage && author.originalLanguage !== 'Desconhecido'
      ? [author.originalLanguage]
      : []
  );
  const genderIdentities = uniqueEnums<AuthorGender>(
    author.genderIdentities && author.genderIdentities.length > 0
      ? author.genderIdentities
      : author.gender && author.gender !== 'desconhecido'
      ? [author.gender]
      : []
  );
  const ethnicIdentities = uniqueEnums<EthnicIdentity>(
    author.ethnicIdentities && author.ethnicIdentities.length > 0
      ? author.ethnicIdentities
      : author.ethnicIdentity && author.ethnicIdentity !== 'desconhecido'
      ? [author.ethnicIdentity]
      : []
  );

  const primaryNationality = nationalities[0] ?? author.nationality ?? 'Desconhecido';
  const primaryLanguage = writingLanguages[0] ?? author.originalLanguage ?? 'Desconhecido';
  const primaryGender: AuthorGender = genderIdentities[0] ?? author.gender ?? 'desconhecido';
  const primaryEthnic: EthnicIdentity = ethnicIdentities[0] ?? author.ethnicIdentity ?? 'desconhecido';

  return {
    ...author,
    name: author.name.trim(),
    fullName: author.fullName?.trim() || author.name.trim(),
    pseudonyms: uniqueStrings(author.pseudonyms ?? []),
    photoUrl: author.photoUrl ?? null,
    bio: author.bio?.trim() || undefined,
    birthDate: author.birthDate?.trim() || undefined,
    deathDate: author.deathDate?.trim() || undefined,
    nationalities,
    birthCountry: author.birthCountry?.trim() || (primaryNationality !== 'Desconhecido' ? primaryNationality : undefined),
    writingLanguages,
    ethnicIdentities,
    genderIdentities,
    informationSources: uniqueStrings(author.informationSources ?? []),
    externalIds: author.externalIds ? { ...author.externalIds } : undefined,
    nationality: primaryNationality,
    originalLanguage: primaryLanguage,
    gender: primaryGender,
    ethnicIdentity: primaryEthnic,
  };
}

export interface RelationalEntities {
  authors: Author[];
  works: Work[];
  editions: Edition[];
  copies: Copy[];
  readingRecords: ReadingRecord[];
}

/**
 * Safely converts flat v1/v2 `Book[]` records into normalized v3 entities:
 * - Multiple physical copies sharing the same `workKey` link to a single `Work`.
 * - Multiple physical copies sharing the same ISBN link to a single `Edition`.
 * - Each physical `Book` becomes a `Copy` with `copy.id === book.id`.
 * - Each `Book` gets an initial `ReadingRecord` preserving reading status,
 *   progress, rating, completion date, and notes.
 */
export function migrateFlatBooksToRelational(
  books: Book[],
  authors: Author[]
): RelationalEntities {
  const normalizedAuthors = authors.map(normalizeAuthor);
  const authorById = new Map(normalizedAuthors.map((a) => [a.id, a]));

  const works: Work[] = [];
  const workByKey = new Map<string, Work>();

  const editions: Edition[] = [];
  const editionByIsbn = new Map<string, Edition>();
  const editionByFallbackKey = new Map<string, Edition>();

  const copies: Copy[] = [];
  const readingRecords: ReadingRecord[] = [];
  const readingCountByWork = new Map<string, number>();

  for (const book of books) {
    const firstAuthorName = authorById.get(book.authorIds[0])?.name ?? '';
    const workKey = book.workKey?.trim() || buildWorkKey(book.title, firstAuthorName);

    let work = workByKey.get(workKey);
    if (!work) {
      work = {
        id: book.workId || `wrk-${workKey.replace(/[^a-z0-9]+/g, '-').slice(0, 40) || book.id}`,
        workKey,
        title: book.title,
        originalTitle: book.subtitle ? `${book.title}: ${book.subtitle}` : undefined,
        authorIds: uniqueStrings(book.authorIds),
        originalPublicationYear: book.publicationYear ?? null,
        originalLanguage: book.originalLanguage || 'Português',
        genres: uniqueStrings([book.genre]),
        subgenres: uniqueStrings([book.subgenre]),
        seriesId: book.seriesId ?? null,
        seriesVolume: book.seriesVolume ?? null,
        arcoCodes: uniqueStrings([book.arcoCode]),
        bibliographicClassifications: [],
        personalTags: uniqueStrings(book.themes ?? []),
        narrativeRepresentations: [],
        contentPotential: book.contentPotential ?? 'nenhum',
      };
      // Ensure work ID uniqueness if two different keys sanitize to same slug
      if (works.some((w) => w.id === work!.id)) {
        work.id = `${work.id}-${works.length + 1}`;
      }
      workByKey.set(workKey, work);
      works.push(work);
    } else {
      // Merge multi-value metadata safely without discarding anything
      work.authorIds = uniqueStrings([...work.authorIds, ...book.authorIds]);
      work.genres = uniqueStrings([...work.genres, book.genre]);
      work.subgenres = uniqueStrings([...work.subgenres, book.subgenre]);
      work.arcoCodes = uniqueStrings([...work.arcoCodes, book.arcoCode]);
      work.personalTags = uniqueStrings([...work.personalTags, ...(book.themes ?? [])]);
      if (work.seriesId == null && book.seriesId) {
        work.seriesId = book.seriesId;
        work.seriesVolume = book.seriesVolume ?? null;
      }
      if (
        book.publicationYear != null &&
        (work.originalPublicationYear == null || book.publicationYear < work.originalPublicationYear)
      ) {
        work.originalPublicationYear = book.publicationYear;
      }
      if ((!work.contentPotential || work.contentPotential === 'nenhum') && book.contentPotential !== 'nenhum') {
        work.contentPotential = book.contentPotential;
      }
    }

    const cleanIsbn = normalizeIsbn(book.isbn ?? '');
    const isbnPair = splitIsbn(book.isbn);
    const fallbackEdKey = `${work.id}::${(book.publisher || '').toLocaleLowerCase('pt-BR')}::${book.publicationYear ?? ''}::${book.pages}`;

    let edition =
      (cleanIsbn.length >= 10 ? editionByIsbn.get(cleanIsbn) : undefined) ??
      editionByFallbackKey.get(fallbackEdKey);

    if (!edition) {
      edition = {
        id: book.editionId || `ed-${book.id}`,
        workId: work.id,
        isbn10: isbnPair.isbn10,
        isbn13: isbnPair.isbn13,
        publisher: book.publisher || 'Não informada',
        publicationYear: book.publicationYear ?? null,
        translators: [],
        illustrators: [],
        language: book.originalLanguage || work.originalLanguage || 'Português',
        pages: Math.max(0, book.pages || 0),
        format: 'impresso',
        bindingType: 'nao_informado',
        coverUrl: book.coverUrl ?? null,
        coverTone: book.coverTone || '#2c4a3e',
        hasCover: Boolean(book.hasCover),
        barcode: cleanIsbn || undefined,
      };
      if (editions.some((e) => e.id === edition!.id)) {
        edition.id = `${edition.id}-${editions.length + 1}`;
      }
      editions.push(edition);
      if (cleanIsbn.length >= 10) editionByIsbn.set(cleanIsbn, edition);
      editionByFallbackKey.set(fallbackEdKey, edition);
    } else {
      // Enrich missing edition fields from another copy of the same edition
      if (!edition.coverUrl && book.coverUrl) {
        edition.coverUrl = book.coverUrl;
        edition.hasCover = true;
      }
      if (!edition.pages && book.pages > 0) edition.pages = book.pages;
      if (!edition.publicationYear && book.publicationYear) edition.publicationYear = book.publicationYear;
    }

    const copy: Copy = {
      id: book.copyId || book.id,
      editionId: edition.id,
      bookcaseId: book.bookcaseId ?? null,
      shelfId: book.shelfId ?? null,
      shelfPosition: null,
      spineThicknessMm: null,
      condition: 'bom',
      acquisitionDate: book.acquisitionDate || new Date().toISOString().slice(0, 10),
      acquisitionType: book.acquisitionType,
      pricePaid: null,
      autographed: false,
      loaned: false,
      physicalNotes: book.notes?.trim() || undefined,
      registeredAt: book.registeredAt || new Date().toISOString(),
      isPartnership: Boolean(book.isPartnership),
      reviewStatus: book.reviewStatus,
      reviewUrl: book.reviewUrl,
      forDeclutter: Boolean(book.forDeclutter),
      awaitingReview: Boolean(book.awaitingReview),
    };
    copies.push(copy);

    const prevReads = readingCountByWork.get(work.id) ?? 0;
    const readingNumber = prevReads + 1;
    readingCountByWork.set(work.id, readingNumber);

    const progressHistory =
      book.pagesRead > 0
        ? [
            {
              date: (book.finishedAt || book.registeredAt || new Date().toISOString()).slice(0, 10),
              page: book.pagesRead,
            },
          ]
        : [];

    const readingRecord: ReadingRecord = {
      id: book.readingRecordId || `read-${book.id}`,
      workId: work.id,
      editionId: edition.id,
      copyId: copy.id,
      status: book.status,
      startedAt:
        book.status === 'lendo' || book.status === 'relendo' || book.status === 'pausado'
          ? (book.registeredAt || new Date().toISOString()).slice(0, 10)
          : null,
      finishedAt: book.finishedAt ?? null,
      currentPage: book.status === 'lido' ? edition.pages : Math.max(0, book.pagesRead || 0),
      progressHistory,
      rating: book.rating ?? null,
      readingNumber: book.status === 'relendo' ? Math.max(2, readingNumber) : readingNumber,
      notes: book.notes?.trim() || undefined,
      experienceTags: [],
    };
    readingRecords.push(readingRecord);
  }

  return {
    authors: normalizedAuthors,
    works,
    editions,
    copies,
    readingRecords,
  };
}

/**
 * Picks the most relevant ReadingRecord for a given copy (falling back to the
 * latest ReadingRecord of the same edition or work).
 */
export function selectPrimaryReadingForCopy(
  copy: Copy,
  edition: Edition,
  recordsByCopy: Map<string, ReadingRecord[]>,
  recordsByWork: Map<string, ReadingRecord[]>
): ReadingRecord | undefined {
  const copyRecords = recordsByCopy.get(copy.id);
  if (copyRecords && copyRecords.length > 0) {
    return [...copyRecords].sort((a, b) => b.readingNumber - a.readingNumber)[0];
  }
  const workRecords = recordsByWork.get(edition.workId);
  if (workRecords && workRecords.length > 0) {
    const byEd = workRecords.filter((r) => r.editionId === edition.id);
    const pool = byEd.length > 0 ? byEd : workRecords;
    return [...pool].sort((a, b) => b.readingNumber - a.readingNumber)[0];
  }
  return undefined;
}

/**
 * Projects normalized relational entities back into the flat `Book[]` array
 * consumed by all existing views, analytics, charts, filters, and CSV export.
 * Each physical `Copy` produces exactly one `Book` entry (`book.id === copy.id`).
 */
export function materializeBooksFromEntities(entities: {
  works: Work[];
  editions: Edition[];
  copies: Copy[];
  readingRecords: ReadingRecord[];
}): Book[] {
  const worksById = new Map(entities.works.map((w) => [w.id, w]));
  const editionsById = new Map(entities.editions.map((e) => [e.id, e]));

  const recordsByCopy = new Map<string, ReadingRecord[]>();
  const recordsByWork = new Map<string, ReadingRecord[]>();
  for (const r of entities.readingRecords) {
    if (r.copyId) {
      const list = recordsByCopy.get(r.copyId) ?? [];
      list.push(r);
      recordsByCopy.set(r.copyId, list);
    }
    const wList = recordsByWork.get(r.workId) ?? [];
    wList.push(r);
    recordsByWork.set(r.workId, wList);
  }

  const books: Book[] = [];

  for (const copy of entities.copies) {
    if (copy.deletedAt) continue;
    const edition = editionsById.get(copy.editionId);
    if (!edition) continue;
    const work = worksById.get(edition.workId);
    if (!work) continue;

    const reading = selectPrimaryReadingForCopy(copy, edition, recordsByCopy, recordsByWork);
    const status = reading?.status ?? 'nao_lido';
    const pagesRead =
      status === 'lido'
        ? edition.pages
        : Math.min(Math.max(0, reading?.currentPage ?? 0), Math.max(0, edition.pages));

    books.push({
      id: copy.id,
      workKey: work.workKey,
      workId: work.id,
      editionId: edition.id,
      copyId: copy.id,
      readingRecordId: reading?.id,
      title: work.title,
      authorIds: work.authorIds,
      isbn: getEditionPrimaryIsbn(edition),
      publisher: edition.publisher,
      publicationYear: edition.publicationYear ?? work.originalPublicationYear,
      pages: edition.pages,
      pagesRead,
      genre: work.genres[0] ?? '',
      subgenre: work.subgenres[0] || undefined,
      themes: work.personalTags,
      originalLanguage: work.originalLanguage || edition.language || 'Português',
      seriesId: work.seriesId ?? null,
      seriesVolume: work.seriesVolume ?? null,
      status,
      rating: reading?.rating ?? null,
      acquisitionType: copy.acquisitionType,
      acquisitionDate: copy.acquisitionDate,
      registeredAt: copy.registeredAt,
      finishedAt: reading?.finishedAt ?? null,
      bookcaseId: copy.bookcaseId ?? null,
      shelfId: copy.shelfId ?? null,
      shelfPosition: copy.shelfPosition ?? null,
      coverUrl: edition.coverUrl ?? null,
      coverTone: edition.coverTone || '#2c4a3e',
      hasCover: edition.hasCover,
      isPartnership: copy.isPartnership,
      reviewStatus: copy.reviewStatus,
      reviewUrl: copy.reviewUrl,
      contentPotential: work.contentPotential ?? 'nenhum',
      forDeclutter: copy.forDeclutter,
      awaitingReview: copy.awaitingReview,
      arcoCode: work.arcoCodes[0] ?? null,
      notes: reading?.notes || copy.physicalNotes || undefined,
    });
  }

  return books;
}

export interface WorkAggregate {
  work: Work;
  authors: Author[];
  editions: Array<{
    edition: Edition;
    copies: Copy[];
  }>;
  readingRecords: ReadingRecord[];
}

export function getWorkAggregate(
  state: Pick<LibraryState, 'works' | 'editions' | 'copies' | 'readingRecords' | 'authors'>,
  workId: string
): WorkAggregate | null {
  const work = state.works.find((w) => w.id === workId);
  if (!work) return null;

  const authorsById = new Map(state.authors.map((a) => [a.id, a]));
  const authors = work.authorIds
    .map((id) => authorsById.get(id))
    .filter((a): a is Author => Boolean(a));

  const editions = state.editions
    .filter((e) => e.workId === work.id)
    .map((edition) => ({
      edition,
      copies: state.copies.filter((c) => c.editionId === edition.id),
    }));

  const readingRecords = state.readingRecords
    .filter((r) => r.workId === work.id)
    .sort((a, b) => b.readingNumber - a.readingNumber);

  return { work, authors, editions, readingRecords };
}

export function getTrashedBooks(
  entities: Pick<LibraryState, 'works' | 'editions' | 'copies' | 'readingRecords'>
): TrashedBookItem[] {
  const trashedCopies = entities.copies.filter((c) => Boolean(c.deletedAt));
  if (trashedCopies.length === 0) return [];

  const activeCopies = trashedCopies.map((c) => ({ ...c, deletedAt: null }));
  const materialized = materializeBooksFromEntities({
    works: entities.works,
    editions: entities.editions,
    copies: activeCopies,
    readingRecords: entities.readingRecords,
  });
  const deletedById = new Map(trashedCopies.map((c) => [c.id, c.deletedAt!]));

  return materialized
    .map((book) => ({
      book,
      deletedAt: deletedById.get(book.id) ?? new Date().toISOString(),
    }))
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

export function getEntityCounts(
  state: Pick<LibraryState, 'authors' | 'works' | 'editions' | 'copies' | 'readingRecords'>
) {
  return {
    authors: state.authors.length,
    works: state.works.length,
    editions: state.editions.length,
    copies: state.copies.filter((c) => !c.deletedAt).length,
    readingRecords: state.readingRecords.length,
  };
}
