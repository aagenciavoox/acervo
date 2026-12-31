import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  findExistingDuplicates,
  mapCategoriesToGenre,
  mapLanguageToPortuguese,
  normalizeCoverUrl,
  parseGoogleBooksVolume,
  parseOpenLibraryEntry,
  parseYearFromDateString,
} from './bookLookup';
import { createSeedState } from '../data/seed';
import { Author } from '../types/library';

describe('bookLookup pure parsers', () => {
  it('maps Google Books volume metadata and upgrades cover URL to HTTPS', () => {
    const parsed = parseGoogleBooksVolume(
      {
        volumeInfo: {
          title: 'Torto Arado',
          subtitle: 'Romance',
          authors: ['Itamar Vieira Junior'],
          publisher: 'Todavia',
          publishedDate: '2019-08-12',
          pageCount: 264,
          categories: ['Fiction / Literary'],
          language: 'pt',
          imageLinks: {
            thumbnail: 'http://books.google.com/books/content?id=abc&printsec=frontcover&edge=curl',
          },
        },
      },
      '9786580309313'
    );

    assert.ok(parsed);
    assert.equal(parsed.title, 'Torto Arado');
    assert.equal(parsed.authorName, 'Itamar Vieira Junior');
    assert.equal(parsed.publicationYear, 2019);
    assert.equal(parsed.pages, 264);
    assert.equal(parsed.genre, 'Romance');
    assert.equal(parsed.originalLanguage, 'Português');
    assert.equal(parsed.source, 'google_books');
    assert.equal(
      parsed.coverUrl,
      'https://books.google.com/books/content?id=abc&printsec=frontcover'
    );
  });

  it('maps Open Library entry with ISBN cover fallback', () => {
    const parsed = parseOpenLibraryEntry(
      {
        title: 'Duna',
        authors: [{ name: 'Frank Herbert' }],
        publishers: [{ name: 'Aleph' }],
        publish_date: 'May 1965',
        number_of_pages: 680,
        subjects: ['Science fiction', 'Space opera'],
      },
      '9788576573135'
    );

    assert.ok(parsed);
    assert.equal(parsed.title, 'Duna');
    assert.equal(parsed.authorName, 'Frank Herbert');
    assert.equal(parsed.publicationYear, 1965);
    assert.equal(parsed.pages, 680);
    assert.equal(parsed.genre, 'Ficção Científica');
    assert.equal(
      parsed.coverUrl,
      'https://covers.openlibrary.org/b/isbn/9788576573135-L.jpg?default=false'
    );
  });

  it('maps categories, languages, years, and cover URLs defensively', () => {
    assert.equal(mapCategoriesToGenre(['Poetry']), 'Poesia');
    assert.equal(mapCategoriesToGenre(['Mystery & Detective']), 'Mistério');
    assert.equal(mapCategoriesToGenre(['History']), 'Não Ficção');
    assert.equal(mapLanguageToPortuguese('en'), 'Inglês');
    assert.equal(mapLanguageToPortuguese('ja'), 'Japonês');
    assert.equal(parseYearFromDateString('12 out 2021'), 2021);
    assert.equal(parseYearFromDateString('sem data'), null);
    assert.equal(normalizeCoverUrl('  http://example.com/a.jpg  '), 'https://example.com/a.jpg');
  });

  it('detects existing duplicates by ISBN or workKey while allowing excludeBookId', () => {
    const seed = createSeedState();
    const authorsById = new Map<string, Author>(seed.authors.map((a) => [a.id, a]));
    const first = seed.books[0];

    const byTitle = findExistingDuplicates(
      seed.books,
      { title: first.title, authorName: authorsById.get(first.authorIds[0])?.name },
      authorsById
    );
    assert.ok(byTitle.some((b) => b.id === first.id));

    const excluded = findExistingDuplicates(
      seed.books,
      { title: first.title, authorName: authorsById.get(first.authorIds[0])?.name },
      authorsById,
      first.id
    );
    assert.ok(!excluded.some((b) => b.id === first.id));

    const isbnBook = seed.books.find((b) => b.isbn && b.isbn.replace(/\D/g, '').length >= 10);
    assert.ok(isbnBook);
    const byIsbn = findExistingDuplicates(seed.books, { isbn: isbnBook.isbn }, authorsById);
    assert.ok(byIsbn.some((b) => b.id === isbnBook.id));
  });
});
