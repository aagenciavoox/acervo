import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import {
  lookupMultiProviderIsbn,
  ServerProviderCredentials,
} from '../src/lib/bibliographic/orchestrator';
import {
  BIBLIOGRAPHIC_PROVIDER_LABELS,
  BibliographicProviderId,
  MergedBibliographicRecord,
} from '../src/lib/bibliographic/types';
import { parseAndNormalizeIsbn } from '../src/lib/bibliographic/isbn';
import { ProviderRateLimiterRegistry } from '../src/lib/bibliographic/rateLimiter';

for (const envFile of ['.env', '.env.local']) {
  const full = path.join(process.cwd(), envFile);
  if (fs.existsSync(full)) {
    dotenv.config({ path: full, override: envFile === '.env.local' });
  }
}

type SampleCategory =
  | 'lancamento'
  | 'antigo'
  | 'nacional'
  | 'importado'
  | 'manga'
  | 'box'
  | 'mesma_obra';

interface RealIsbnSample {
  isbn: string;
  category: SampleCategory;
  expectedHint: string;
}

/**
 * 40 real published ISBNs spanning all 7 categories:
 * - lancamento (6): recent Brazilian releases (2022–2025)
 * - antigo (6): older / classic editions (including ISBN-10)
 * - nacional (6): Brazilian literature & non-fiction
 * - importado (6): imported editions (EN / ES / FR)
 * - manga (5): Brazilian & imported mangas (JBC, Panini, NewPOP, VIZ)
 * - box (5): box sets & collector slipcases
 * - mesma_obra (6): different editions of the same work (1984 x2, Duna x2, O Pequeno Príncipe x2)
 */
const REAL_ISBN_SAMPLES: RealIsbnSample[] = [
  // 1. Lançamentos recentes (BR)
  { isbn: '9786559212163', category: 'lancamento', expectedHint: 'Salvar o fogo (Itamar Vieira Junior, Todavia 2023)' },
  { isbn: '9786556925349', category: 'lancamento', expectedHint: 'Tudo é rio (Carla Madeira, Record)' },
  { isbn: '9786559790920', category: 'lancamento', expectedHint: 'A biblioteca da meia-noite (Matt Haig, Bertrand)' },
  { isbn: '9786555606027', category: 'lancamento', expectedHint: 'O avesso da pele (Jeferson Tenório, Companhia das Letras)' },
  { isbn: '9786588239414', category: 'lancamento', expectedHint: 'A vegetariana / lançamento BR' },
  { isbn: '9786559210770', category: 'lancamento', expectedHint: 'A cabeça do santo / Todavia' },

  // 2. Livros antigos / clássicos (incluindo ISBN-10)
  { isbn: '8535902775', category: 'antigo', expectedHint: 'A hora da estrela (Clarice Lispector, ISBN-10)' },
  { isbn: '8508040407', category: 'antigo', expectedHint: 'Memórias póstumas de Brás Cubas (Ática, ISBN-10)' },
  { isbn: '8535909559', category: 'antigo', expectedHint: 'Capitães da Areia (Jorge Amado, ISBN-10)' },
  { isbn: '0141036141', category: 'antigo', expectedHint: 'Nineteen Eighty-Four (Penguin UK, ISBN-10)' },
  { isbn: '9788520923252', category: 'antigo', expectedHint: 'Grande Sertão: Veredas (Nova Fronteira)' },
  { isbn: '9788501012074', category: 'antigo', expectedHint: 'Vidas Secas (Graciliano Ramos, Record)' },

  // 3. Nacionais (editoras brasileiras variadas)
  { isbn: '9788588808867', category: 'nacional', expectedHint: 'Torto Arado (Itamar Vieira Junior, Todavia)' },
  { isbn: '9788535911664', category: 'nacional', expectedHint: 'Quarto de despejo (Carolina Maria de Jesus)' },
  { isbn: '9788535920420', category: 'nacional', expectedHint: 'A metamorfose / Companhia das Letras' },
  { isbn: '9788594540188', category: 'nacional', expectedHint: 'DarkSide Books (edição nacional)' },
  { isbn: '9788580575392', category: 'nacional', expectedHint: 'A culpa é das estrelas (Intrínseca)' },
  { isbn: '9788532530783', category: 'nacional', expectedHint: 'Harry Potter e a Pedra Filosofal (Rocco)' },

  // 4. Importados (EN / ES / FR)
  { isbn: '9780441172719', category: 'importado', expectedHint: 'Dune (Frank Herbert, Ace USA)' },
  { isbn: '9780547928227', category: 'importado', expectedHint: 'The Hobbit (J.R.R. Tolkien, Houghton Mifflin)' },
  { isbn: '9780061120084', category: 'importado', expectedHint: 'To Kill a Mockingbird (Harper Lee, EN)' },
  { isbn: '9780140449136', category: 'importado', expectedHint: 'The Count of Monte Cristo (Penguin Classics EN)' },
  { isbn: '9788497592208', category: 'importado', expectedHint: 'Cien años de soledad (Debolsillo ES)' },
  { isbn: '9782070360024', category: 'importado', expectedHint: "L'Étranger (Albert Camus, Folio FR)" },

  // 5. Mangás (nacionais e importados)
  { isbn: '9788545702870', category: 'manga', expectedHint: 'Akira Vol. 1 (JBC)' },
  { isbn: '9788542602920', category: 'manga', expectedHint: 'One Piece / Panini Mangá' },
  { isbn: '9788577875320', category: 'manga', expectedHint: 'Death Note Black Edition Vol. 1 (JBC)' },
  { isbn: '9781421585642', category: 'manga', expectedHint: 'My Hero Academia Vol. 1 (VIZ Media EN)' },
  { isbn: '9781974700523', category: 'manga', expectedHint: 'Demon Slayer Vol. 1 (VIZ Media EN)' },

  // 6. Boxes / coleções
  { isbn: '9788595086357', category: 'box', expectedHint: 'Box Trilogia O Senhor dos Anéis (HarperCollins BR)' },
  { isbn: '9788576574729', category: 'box', expectedHint: 'Box Trilogia Fundação / Aleph' },
  { isbn: '9788532530837', category: 'box', expectedHint: 'Box Harry Potter (Rocco)' },
  { isbn: '9786555110999', category: 'box', expectedHint: 'Box HarperCollins / coleção BR' },
  { isbn: '9780545162074', category: 'box', expectedHint: 'Harry Potter Paperback Box Set (Scholastic EN)' },

  // 7. Edições diferentes da mesma obra (1984 x2, Duna x2, O Pequeno Príncipe x2)
  { isbn: '9788535914849', category: 'mesma_obra', expectedHint: '1984 — Edição Companhia das Letras (2009)' },
  { isbn: '9786555522266', category: 'mesma_obra', expectedHint: '1984 — Edição Principis / Ciranda Cultural' },
  { isbn: '9788576573135', category: 'mesma_obra', expectedHint: 'Duna — Edição Aleph Capa Dura' },
  { isbn: '9780593099322', category: 'mesma_obra', expectedHint: 'Dune — Deluxe Edition Ace (EN)' },
  { isbn: '9788522005239', category: 'mesma_obra', expectedHint: 'O Pequeno Príncipe — Agir' },
  { isbn: '9788595081512', category: 'mesma_obra', expectedHint: 'O Pequeno Príncipe — HarperCollins' },
];

const PROVIDERS: BibliographicProviderId[] = [
  'bookinfo',
  'brasilapi_cbl',
  'brasilapi_mercado_editorial',
  'google_books',
  'isbnlab',
  'open_library',
];

function countFilledFields(record: MergedBibliographicRecord): number {
  let filled = 0;
  if (record.title) filled += 1;
  if (record.subtitle) filled += 1;
  if (record.authors.length > 0) filled += 1;
  if (record.translators.length > 0) filled += 1;
  if (record.illustrators.length > 0) filled += 1;
  if (record.publisher) filled += 1;
  if (record.imprint) filled += 1;
  if (record.publicationYear) filled += 1;
  if (record.editionNumber) filled += 1;
  if (record.language) filled += 1;
  if (record.pages > 0) filled += 1;
  if (record.format) filled += 1;
  if (record.seriesName) filled += 1;
  if (record.seriesVolume != null) filled += 1;
  if (record.genres.length > 0) filled += 1;
  if (record.subjects.length > 0) filled += 1;
  if (record.synopsis) filled += 1;
  if (record.coverUrl) filled += 1;
  return filled;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function runBenchmark() {
  // Validate all 40 ISBNs check digits before running
  const invalidSamples = REAL_ISBN_SAMPLES.filter((s) => {
    const info = parseAndNormalizeIsbn(s.isbn);
    return !info || !info.checksumValid;
  });
  if (invalidSamples.length > 0) {
    console.error('INVALID ISBN CHECK DIGITS IN SAMPLE:', invalidSamples);
    process.exit(1);
  }

  const credentials: ServerProviderCredentials = {
    googleBooksApiKey: process.env.GOOGLE_BOOKS_API_KEY?.trim() || undefined,
    isbnLabApiToken: process.env.ISBNLAB_API_TOKEN?.trim() || undefined,
    bookinfoApiBaseUrl: process.env.BOOKINFO_API_BASE_URL?.trim() || undefined,
    bookinfoApiToken: process.env.BOOKINFO_API_TOKEN?.trim() || undefined,
    bookinfoAccessConfirmed: process.env.BOOKINFO_ACCESS_CONFIRMED === 'true',
  };

  const limiter = new ProviderRateLimiterRegistry();
  const perProvider = new Map<
    BibliographicProviderId,
    {
      queried: number;
      exactFound: number;
      notFound: number;
      rateLimited: number;
      unavailable: number;
      disabledOrUnconfigured: number;
      rejectedMismatch: number;
      totalFields: number;
      latencies: number[];
      validCoversContributed: number;
    }
  >();

  for (const p of PROVIDERS) {
    perProvider.set(p, {
      queried: 0,
      exactFound: 0,
      notFound: 0,
      rateLimited: 0,
      unavailable: 0,
      disabledOrUnconfigured: 0,
      rejectedMismatch: 0,
      totalFields: 0,
      latencies: [],
      validCoversContributed: 0,
    });
  }

  const perCategory = new Map<
    SampleCategory,
    { total: number; found: number; validCover: number; conflicts: number; totalFields: number }
  >();

  const rows: Array<{
    isbn: string;
    category: SampleCategory;
    status: string;
    title: string;
    fields: number;
    hasValidCover: boolean;
    coverSource: string;
    conflicts: number;
    primarySource: string;
    totalLatencyMs: number;
  }> = [];

  console.log(`Starting live benchmark for ${REAL_ISBN_SAMPLES.length} real ISBNs...`);

  for (let i = 0; i < REAL_ISBN_SAMPLES.length; i++) {
    const sample = REAL_ISBN_SAMPLES[i];
    const t0 = Date.now();
    const merged = await lookupMultiProviderIsbn(sample.isbn, {
      credentials,
      rateLimiter: limiter,
      queryAllProviders: true,
      maxRetries: 1,
      retryDelaysMs: [350],
      timeoutMs: 6000,
    });
    const totalLatencyMs = Date.now() - t0;

    // Aggregate per provider
    for (const trace of merged.providerTraces) {
      const stats = perProvider.get(trace.provider)!;
      if (trace.status === 'disabled' || trace.status === 'unconfigured') {
        stats.disabledOrUnconfigured += 1;
        continue;
      }
      stats.queried += 1;
      if (trace.latencyMs > 0) stats.latencies.push(trace.latencyMs);
      if (trace.status === 'found' && trace.matchedIsbnExact) {
        stats.exactFound += 1;
        stats.totalFields += trace.fieldsReturned.length;
      } else if (trace.status === 'not_found') {
        stats.notFound += 1;
      } else if (trace.status === 'rate_limited') {
        stats.rateLimited += 1;
      } else if (trace.status === 'rejected_mismatch') {
        stats.rejectedMismatch += 1;
      } else {
        stats.unavailable += 1;
      }
    }

    // Track validated covers per provider
    const validCoverSources = new Set(
      merged.coverCandidates
        .filter((c) => c.validationStatus === 'valid')
        .map((c) => c.source)
    );
    for (const src of validCoverSources) {
      const stats = perProvider.get(src);
      if (stats) stats.validCoversContributed += 1;
    }

    const filledFields = countFilledFields(merged);
    const hasValidCover = Boolean(merged.coverUrl);

    const catStats = perCategory.get(sample.category) ?? {
      total: 0,
      found: 0,
      validCover: 0,
      conflicts: 0,
      totalFields: 0,
    };
    catStats.total += 1;
    if (merged.overallStatus === 'found') {
      catStats.found += 1;
      catStats.totalFields += filledFields;
    }
    if (hasValidCover) catStats.validCover += 1;
    if (merged.conflicts.length > 0) catStats.conflicts += 1;
    perCategory.set(sample.category, catStats);

    rows.push({
      isbn: sample.isbn,
      category: sample.category,
      status: merged.overallStatus,
      title: merged.title || '(não localizado)',
      fields: filledFields,
      hasValidCover,
      coverSource: merged.fieldProvenance.coverUrl?.sourceLabel ?? '—',
      conflicts: merged.conflicts.length,
      primarySource: merged.primarySource
        ? BIBLIOGRAPHIC_PROVIDER_LABELS[merged.primarySource]
        : '—',
      totalLatencyMs,
    });
  }

  const totalFound = rows.filter((r) => r.status === 'found').length;
  const totalValidCovers = rows.filter((r) => r.hasValidCover).length;
  const totalWithConflicts = rows.filter((r) => r.conflicts > 0).length;
  const avgFieldsMerged =
    totalFound > 0
      ? (
          rows.filter((r) => r.status === 'found').reduce((s, r) => s + r.fields, 0) /
          totalFound
        ).toFixed(1)
      : '0.0';

  const summary = {
    sampleSize: REAL_ISBN_SAMPLES.length,
    merged: {
      exactFound: totalFound,
      exactFoundPct: Number(((totalFound / REAL_ISBN_SAMPLES.length) * 100).toFixed(1)),
      validCovers: totalValidCovers,
      validCoversPct: Number(((totalValidCovers / REAL_ISBN_SAMPLES.length) * 100).toFixed(1)),
      avgFieldsOf18: Number(avgFieldsMerged),
      itemsWithConflicts: totalWithConflicts,
      avgTotalLatencyMs: Math.round(
        rows.reduce((s, r) => s + r.totalLatencyMs, 0) / rows.length
      ),
    },
    byProvider: PROVIDERS.map((p) => {
      const s = perProvider.get(p)!;
      const avgMs =
        s.latencies.length > 0
          ? Math.round(s.latencies.reduce((a, b) => a + b, 0) / s.latencies.length)
          : null;
      return {
        provider: p,
        label: BIBLIOGRAPHIC_PROVIDER_LABELS[p],
        queried: s.queried,
        exactFound: s.exactFound,
        exactFoundPct:
          s.queried > 0 ? Number(((s.exactFound / s.queried) * 100).toFixed(1)) : 0,
        validCovers: s.validCoversContributed,
        avgFieldsWhenFound:
          s.exactFound > 0 ? Number((s.totalFields / s.exactFound).toFixed(1)) : 0,
        notFound: s.notFound,
        rateLimited: s.rateLimited,
        unavailable: s.unavailable,
        disabledOrUnconfigured: s.disabledOrUnconfigured,
        rejectedMismatch: s.rejectedMismatch,
        avgLatencyMs: avgMs,
        p95LatencyMs: s.latencies.length > 0 ? percentile(s.latencies, 95) : null,
      };
    }),
    byCategory: Array.from(perCategory.entries()).map(([cat, s]) => ({
      category: cat,
      total: s.total,
      found: s.found,
      foundPct: Number(((s.found / s.total) * 100).toFixed(1)),
      validCovers: s.validCover,
      avgFieldsWhenFound: s.found > 0 ? Number((s.totalFields / s.found).toFixed(1)) : 0,
      conflicts: s.conflicts,
    })),
    rows,
  };

  console.log('\n=== BENCHMARK_JSON_START ===');
  console.log(JSON.stringify(summary, null, 2));
  console.log('=== BENCHMARK_JSON_END ===');
}

runBenchmark().catch((err) => {
  console.error(err);
  process.exit(1);
});
