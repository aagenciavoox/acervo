import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectNonBookProductBarcode,
  isBrazilianIsbn,
  isbn10To13,
  isbn13To10,
  isStrictIsbn10,
  isStrictIsbn13,
  parseAndNormalizeIsbn,
} from './isbn';
import {
  sanitizeCoverUrl,
  validateCoverCandidate,
  validateCoverCandidates,
} from './coverValidation';
import { parseBrasilApiResponse } from './adapters/brasilApiAdapter';
import { parseGoogleBooksResponse } from './adapters/googleBooksAdapter';
import { parseOpenLibraryEdition } from './adapters/openLibraryAdapter';
import { parseIsbnLabResponse } from './adapters/isbnLabAdapter';
import {
  fetchBookinfoProvider,
  isBookinfoReadyOnServer,
  parseBookinfoPayload,
} from './adapters/bookinfoAdapter';
import { mergeProviderCandidates } from './merger';
import {
  buildProviderStatusList,
  lookupMultiProviderIsbn,
} from './orchestrator';
import { ProviderRateLimiterRegistry } from './rateLimiter';
import {
  createInitialIntakePreviewState,
  processSmartScan,
} from '../../data/intakePreview';

test('1. ISBN-10 / ISBN-13 check digit validation, conversion, Brazilian prefix, and non-book EAN detection', () => {
  // Valid ISBN-13 (Brazilian) & conversion to ISBN-10
  assert.equal(isStrictIsbn13('9788535914849'), true);
  assert.equal(isBrazilianIsbn('9788535914849'), true);
  assert.equal(isbn13To10('9788535914849'), '8535914846');
  assert.equal(isStrictIsbn10('8535914846'), true);
  assert.equal(isbn10To13('8535914846'), '9788535914849');

  // Valid ISBN-10 with leading zero & X check digit
  assert.equal(isStrictIsbn10('0141036141'), true);
  assert.equal(isbn10To13('0141036141'), '9780141036144');
  assert.equal(isBrazilianIsbn('0141036141'), false);

  // Invalid check digits rejected
  assert.equal(isStrictIsbn13('9788535914840'), false);
  assert.equal(isStrictIsbn10('8535914845'), false);

  // Non-bibliographic EANs detected BEFORE any book API call
  const brRetail = detectNonBookProductBarcode('7891000100103');
  assert.ok(brRetail && brRetail.barcodeKind === 'ean13_comercial');

  const issnMagazine = detectNonBookProductBarcode('9770104178005');
  assert.ok(issnMagazine && issnMagazine.barcodeKind === 'issn_977');

  const upcA = detectNonBookProductBarcode('036000291452');
  assert.ok(upcA && upcA.barcodeKind === 'upc_a');

  const ean8 = detectNonBookProductBarcode('96385074');
  assert.ok(ean8 && ean8.barcodeKind === 'ean8');

  // Real ISBN is NOT flagged as non-book EAN
  assert.equal(detectNonBookProductBarcode('9788535914849'), null);
  assert.ok(parseAndNormalizeIsbn('978-65-5560-001-8'));
  assert.equal(isBrazilianIsbn('9786555600018'), true);

  // In USB scanner flow, non-book EAN never creates a book or triggers lookup
  let intake = createInitialIntakePreviewState();
  intake = processSmartScan(intake, 'E01-P01').state;
  const eanRes = processSmartScan(intake, '7891000100103');
  assert.equal(eanRes.event.kind, 'ean_nao_bibliografico');
  assert.equal(eanRes.queuedItemForLookup, null);
  assert.equal(eanRes.state.queue.length, 0);
});

test('2. Bookinfo stays strictly disabled until server endpoint, token, and access confirmation exist', async () => {
  assert.equal(isBookinfoReadyOnServer({}), false);
  assert.equal(
    isBookinfoReadyOnServer({
      baseUrl: 'https://example.bookinfo.invalid/v1',
      apiKey: 'tok',
      accessConfirmed: false,
    }),
    false
  );
  assert.equal(
    isBookinfoReadyOnServer({
      baseUrl: 'http://insecure.invalid/v1',
      apiKey: 'tok',
      accessConfirmed: true,
    }),
    false
  );

  let fetchCalled = false;
  const res = await fetchBookinfoProvider({
    isbn: '9788535914849',
    isbn13: '9788535914849',
    isbn10: '8535914846',
    isBrazilian: true,
    fetchImpl: async () => {
      fetchCalled = true;
      return new Response('{}', { status: 200 });
    },
    timeoutMs: 2000,
    baseUrl: undefined,
    apiKey: undefined,
    accessConfirmed: false,
  });
  assert.equal(res.status, 'disabled');
  assert.equal(fetchCalled, false);

  // Verify Bookinfo parser maps fields cleanly once authorized
  const parsed = parseBookinfoPayload(
    {
      isbn13: '9788535914849',
      titulo: '1984',
      contribuicoes: [
        { nome: 'George Orwell', tipo_de_contribuicao: 'Autor' },
        { nome: 'Alexandre Hubner', tipo_de_contribuicao: 'Tradutor' },
      ],
      editora: { nome_fantasia: 'Companhia das Letras' },
      selo: { nome: 'Companhia de Bolso' },
      ano_edicao: 2009,
      paginas: 416,
      idioma: 'pt-BR',
    },
    '9788535914849',
    true,
    45
  );
  assert.ok(parsed);
  assert.equal(parsed.matchedIsbnExact, true);
  assert.deepEqual(parsed.authors, ['George Orwell']);
  assert.deepEqual(parsed.translators, ['Alexandre Hubner']);
  assert.equal(parsed.imprint, 'Companhia de Bolso');
});

test('3. Open Library enforces default=false and prioritizes cover ID; cover validator blocks placeholders and mismatches', async () => {
  const ol = parseOpenLibraryEdition(
    {
      title: '1984',
      isbn_13: ['9788535914849'],
      publishers: ['Companhia das Letras'],
      publish_date: '2009',
      edition_name: '1ª ed.',
      number_of_pages: 416,
      covers: [8172473],
      languages: [{ key: '/languages/por' }],
      contributors: [
        { role: 'Translator', name: 'Alexandre Hubner' },
        { role: 'Translator', name: 'Heloísa Jahn' },
      ],
    },
    '9788535914849',
    true,
    80,
    { resolvedAuthors: ['George Orwell'] }
  );

  assert.ok(ol);
  assert.equal(ol.coverCandidates.length, 1);
  assert.equal(
    ol.coverCandidates[0].url,
    'https://covers.openlibrary.org/b/id/8172473-L.jpg?default=false'
  );
  assert.equal(ol.coverCandidates[0].coverId, 8172473);
  assert.deepEqual(ol.translators, ['Alexandre Hubner', 'Heloísa Jahn']);

  // Sanitizer enforces default=false on Open Library even if omitted
  assert.equal(
    sanitizeCoverUrl('http://covers.openlibrary.org/b/id/8172473-L.jpg'),
    'https://covers.openlibrary.org/b/id/8172473-L.jpg?default=false'
  );

  // Tiny 43-byte 1x1 GIF placeholder is rejected
  const tiny = await validateCoverCandidate(ol.coverCandidates[0], {
    fetchImpl: async () =>
      new Response(null, {
        status: 200,
        headers: { 'content-type': 'image/gif', 'content-length': '43' },
      }),
    isOnlineImpl: () => true,
  });
  assert.equal(tiny.validationStatus, 'rejected');

  // Ebook, foreign mismatch, box mismatch, and other-edition covers are NEVER auto-accepted
  const { valid, rejected } = await validateCoverCandidates(
    [
      {
        url: 'https://covers.example.com/ebook.jpg',
        source: 'google_books',
        sourceLabel: 'Google Books',
        isExactEditionMatch: true,
        isEbook: true,
        isForeignMismatch: false,
        isBoxMismatch: false,
        validated: false,
      },
      {
        url: 'https://covers.example.com/foreign.jpg',
        source: 'open_library',
        sourceLabel: 'Open Library',
        isExactEditionMatch: true,
        isEbook: false,
        isForeignMismatch: true,
        isBoxMismatch: false,
        validated: false,
      },
      {
        url: 'https://covers.example.com/box.jpg',
        source: 'google_books',
        sourceLabel: 'Google Books',
        isExactEditionMatch: true,
        isEbook: false,
        isForeignMismatch: false,
        isBoxMismatch: true,
        validated: false,
      },
      {
        url: 'https://covers.example.com/wrong-edition.jpg',
        source: 'google_books',
        sourceLabel: 'Google Books',
        isExactEditionMatch: false,
        isEbook: false,
        isForeignMismatch: false,
        isBoxMismatch: false,
        validated: false,
      },
    ],
    { isOnlineImpl: () => true }
  );
  assert.equal(valid.length, 0);
  assert.equal(rejected.length, 4);
});

test('4. Field-level merge records provenance, deduplicates translators from BrasilAPI authors, and preserves conflicts', async () => {
  const brCbl = parseBrasilApiResponse(
    {
      isbn: '9788535914849',
      title: '1984',
      authors: ['George Orwell', 'Alexandre Hubner', 'Heloisa Jahn'],
      publisher: 'Companhia das Letras',
      synopsis: 'Publicada originalmente em 1949, a distopia futurista 1984...',
      year: 2009,
      format: 'PHYSICAL',
      page_count: 416,
      subjects: ['Literatura'],
      cover_url: null,
    },
    '9788535914849',
    'brasilapi_cbl',
    120
  )!;

  const ol = parseOpenLibraryEdition(
    {
      title: '1984',
      isbn_13: ['9788535914849'],
      publishers: ['Companhia das Letras'],
      publish_date: '2010', // Intentional conflict to verify conflict preservation
      edition_name: '1ª ed.',
      number_of_pages: 416,
      covers: [8172473],
      languages: [{ key: '/languages/por' }],
      contributors: [
        { role: 'Translator', name: 'Alexandre Hubner' },
        { role: 'Translator', name: 'Heloisa Jahn' },
      ],
    },
    '9788535914849',
    true,
    95,
    { resolvedAuthors: ['George Orwell'] }
  )!;

  const gbEbook = parseGoogleBooksResponse(
    {
      items: [
        {
          volumeInfo: {
            title: '1984 (eBook)',
            authors: ['George Orwell'],
            publisher: 'Companhia das Letras',
            language: 'pt',
            industryIdentifiers: [{ type: 'ISBN_13', identifier: '9788535914849' }],
            imageLinks: { thumbnail: 'https://books.google.com/ebook.jpg' },
          },
          saleInfo: { isEbook: true },
        },
      ],
    },
    '9788535914849',
    true,
    110
  )!;

  const isbnLab = parseIsbnLabResponse(
    {
      isbn13: '9788535914849',
      title: '1984',
      imprint: 'Companhia das Letras',
      languageCode: 'pt',
      genres: ['Ficção Científica'],
    },
    '9788535914849',
    true,
    75
  )!;

  const merged = await mergeProviderCandidates({
    queriedIsbn: '9788535914849',
    priorityOrder: [
      'bookinfo',
      'brasilapi_cbl',
      'brasilapi_mercado_editorial',
      'google_books',
      'isbnlab',
      'open_library',
    ],
    candidates: [brCbl, ol, gbEbook, isbnLab],
    traces: [],
    coverValidationOptions: {
      fetchImpl: async () =>
        new Response(null, {
          status: 200,
          headers: { 'content-type': 'image/jpeg', 'content-length': '24500' },
        }),
      isOnlineImpl: () => true,
    },
  });

  assert.equal(merged.overallStatus, 'found');
  // Translators removed from flat BrasilAPI authors array!
  assert.deepEqual(merged.authors, ['George Orwell']);
  assert.deepEqual(merged.translators, ['Alexandre Hubner', 'Heloisa Jahn']);
  // Per-field provenance recorded with source + timestamp
  assert.equal(merged.fieldProvenance.title?.source, 'brasilapi_cbl');
  assert.equal(merged.fieldProvenance.translators?.source, 'open_library');
  assert.equal(merged.fieldProvenance.imprint?.source, 'isbnlab');
  assert.equal(merged.fieldProvenance.coverUrl?.source, 'open_library');
  // Ebook cover from Google Books was rejected, Open Library physical cover was chosen
  assert.equal(
    merged.coverUrl,
    'https://covers.openlibrary.org/b/id/8172473-L.jpg?default=false'
  );
  assert.ok(merged.rejectedCoverCandidates.some((c) => c.source === 'google_books' && c.isEbook));
  // Year conflict preserved (2009 vs 2010)
  const yearConflict = merged.conflicts.find((c) => c.field === 'publicationYear');
  assert.ok(yearConflict);
  assert.equal(yearConflict.chosenValue, '2009');
  assert.equal(yearConflict.alternatives[0].value, '2010');
});

test('5. Orchestrator enforces 429 rate-limit backoff and never exposes server secrets in provider status', async () => {
  const limiter = new ProviderRateLimiterRegistry();
  const fakeSecret = 'SUPER_SECRET_TOKEN_12345';

  const statusList = buildProviderStatusList({
    credentials: {
      googleBooksApiKey: fakeSecret,
      isbnLabApiToken: fakeSecret,
      bookinfoApiBaseUrl: 'https://private.example.invalid/api',
      bookinfoApiToken: fakeSecret,
      bookinfoAccessConfirmed: false,
    },
    rateLimiter: limiter,
  });

  // Ensure raw secrets NEVER appear anywhere in status payload
  const serialized = JSON.stringify(statusList);
  assert.equal(serialized.includes(fakeSecret), false);

  const bookinfoStatus = statusList.find((p) => p.id === 'bookinfo')!;
  assert.equal(bookinfoStatus.enabled, false);
  assert.equal(bookinfoStatus.accessConfirmed, false);

  // Trigger HTTP 429 on Google Books and verify rate_limited health + cooldown
  const result = await lookupMultiProviderIsbn('9788535914849', {
    rateLimiter: limiter,
    sleepImpl: async () => {},
    isOnlineImpl: () => true,
    runtimeConfig: {
      enabledByProvider: {
        bookinfo: false,
        brasilapi_cbl: false,
        brasilapi_mercado_editorial: false,
        google_books: true,
        isbnlab: false,
        open_library: false,
      },
    },
    fetchImpl: async () =>
      new Response('Too Many Requests', {
        status: 429,
        headers: { 'retry-after': '60' },
      }),
  });

  assert.equal(result.overallStatus, 'service_unavailable');
  const gbTrace = result.providerTraces.find((t) => t.provider === 'google_books');
  assert.ok(gbTrace);
  assert.equal(gbTrace.status, 'rate_limited');
  assert.equal(limiter.canCallNow('google_books').ok, false);
});
