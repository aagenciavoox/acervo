import {
  Author,
  Book,
  Bookcase,
  Continent,
  Copy,
  ETHNIC_LABELS,
  EthnicIdentity,
  GENDER_LABELS,
  AuthorGender,
  READING_STATUS_LABELS,
  ReadingStatus,
  Series,
} from '../types/library';

export interface DistributionItem {
  key: string;
  label: string;
  count: number;
  percentage: number;
}

export interface BookcaseSummary {
  bookcase: Bookcase;
  bookCount: number;
  shelfCount: number;
  totalCapacity: number;
  availableSpace: number;
  occupancyPct: number;
  shelfCounts: Record<string, number>;
}

export interface SeriesSummary {
  series: Series;
  ownedVolumes: number[];
  missingVolumes: number[];
  ownedBooks: Book[];
  readCount: number;
  isComplete: boolean;
  isIncomplete: boolean;
  isOngoing: boolean;
  isStartedNotFinished: boolean;
  classification: 'completa' | 'incompleta' | 'em_andamento';
}

export interface OverviewMetrics {
  totalPhysicalCopies: number;
  totalDistinctWorks: number;
  totalAuthors: number;
  totalSeries: number;
  totalPages: number;
  readPages: number;
  readCopiesCount: number;
  percentRead: number;
}

export interface StatusMetrics {
  counts: Record<ReadingStatus, number>;
  items: Array<{
    status: ReadingStatus;
    label: string;
    count: number;
    percentage: number;
  }>;
}

export interface ShelvesMetrics {
  totalBookcases: number;
  totalShelves: number;
  totalCapacity: number;
  totalPlaced: number;
  availableSpace: number;
  unassignedBooks: Book[];
  summaries: BookcaseSummary[];
}

export interface DiversityMetrics {
  gender: DistributionItem[];
  ethnicIdentity: DistributionItem[];
  nationalities: DistributionItem[];
  continents: DistributionItem[];
  brazilianVsForeign: {
    brazilian: number;
    foreign: number;
    unknown: number;
    brazilianPct: number;
    foreignPct: number;
    unknownPct: number;
  };
  originalLanguages: DistributionItem[];
  ownedVsReadAuthors: {
    ownedCount: number;
    readCount: number;
    unreadOnlyCount: number;
    readPct: number;
  };
  unknownInfoPct: number;
  authorsWithIncompleteInfo: Author[];
}

export interface LiteraryProfileMetrics {
  genres: DistributionItem[];
  subgenres: DistributionItem[];
  topAuthorsPresent: Array<{ authorId: string; name: string; count: number }>;
  topAuthorsRead: Array<{ authorId: string; name: string; count: number }>;
  publishers: DistributionItem[];
  themes: DistributionItem[];
  standaloneVsSeries: {
    standaloneCount: number;
    seriesCount: number;
    standalonePct: number;
    seriesPct: number;
  };
  decades: DistributionItem[];
}

export interface SeriesMetrics {
  complete: SeriesSummary[];
  incomplete: SeriesSummary[];
  ongoing: SeriesSummary[];
  totalMissingVolumes: number;
  startedNotFinished: SeriesSummary[];
  allSummaries: SeriesSummary[];
}

export interface AcquisitionMetrics {
  comprado: number;
  recebido: number;
  presente: number;
  duplicateGroups: Array<{ workKey: string; title: string; books: Book[] }>;
  duplicateExtrasCount: number;
  declutterBooks: Book[];
  byYear: Array<{ year: string; count: number }>;
  byMonth: Array<{ monthKey: string; label: string; count: number }>;
}

export interface ContentMetrics {
  receivedFromPublishers: Book[];
  pendingPartnershipReads: Book[];
  pendingReviews: Book[];
  reviewed: Book[];
  contentPotential: Book[];
}

export type PendingTier = 'correcao' | 'bibliografico' | 'opcional';

export type PendingReasonCode =
  | 'awaiting_review'
  | 'missing_location'
  | 'missing_title'
  | 'missing_classification'
  | 'missing_author'
  | 'missing_publisher'
  | 'missing_year'
  | 'missing_pages'
  | 'missing_cover'
  | 'missing_physical_dimensions'
  | 'optional_duplicate_check';

export interface PendingReason {
  code: PendingReasonCode;
  tier: PendingTier;
  label: string;
}

export interface PendingCopyRow {
  book: Book;
  highestTier: PendingTier;
  corrections: PendingReason[];
  bibliographicGaps: PendingReason[];
  optionalSuggestions: PendingReason[];
  allReasons: PendingReason[];
}

export interface PendingMetrics {
  missingCover: Book[];
  missingClassification: Book[];
  missingLocation: Book[];
  incompleteAuthors: Author[];
  possibleDuplicates: Array<{ workKey: string; title: string; books: Book[] }>;
  awaitingReview: Book[];
  /** Unified single row per exemplar grouping all its reasons across the 3 tiers */
  groupedCopies: PendingCopyRow[];
  /** Copies that require mandatory correction (awaiting review, missing location, missing title) */
  correctionRows: PendingCopyRow[];
  /** Copies with incomplete bibliographic metadata (genre, author, publisher, year, pages) */
  bibliographicRows: PendingCopyRow[];
  /** Copies with optional enrichment suggestions (cover, physical dimensions, duplicate check) */
  optionalRows: PendingCopyRow[];
  /** Authors with optional biographical or diversity data still unfilled */
  optionalAuthors: Author[];
  /** Unique copies needing mandatory correction */
  mandatoryCount: number;
  /** Unique copies with incomplete bibliographic information */
  bibliographicCount: number;
  /** Optional enrichment suggestions (copies + optional author profiles) */
  optionalCount: number;
  /** Mandatory pending count (never inflated by optional cover, dimensions, bio, or diversity) */
  totalPendingItems: number;
}

export interface RecentActivityMetrics {
  latestRegistered: Book[];
  currentReadings: Book[];
  latestFinished: Book[];
  latestAcquisitions: Book[];
}

export interface CollectionAnalytics {
  overview: OverviewMetrics;
  status: StatusMetrics;
  shelves: ShelvesMetrics;
  diversity: DiversityMetrics;
  literaryProfile: LiteraryProfileMetrics;
  series: SeriesMetrics;
  acquisitions: AcquisitionMetrics;
  content: ContentMetrics;
  pending: PendingMetrics;
  recent: RecentActivityMetrics;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildWorkKey(title: string, authorName = ''): string {
  const t = normalizeText(title);
  const a = normalizeText(authorName);
  return a ? `${t}::${a}` : t;
}

export function normalizeIsbn(value: string): string {
  return value.replace(/[^0-9Xx]/g, '').toUpperCase();
}

export function isAuthorIncomplete(author: Author): boolean {
  return (
    author.gender === 'desconhecido' ||
    author.ethnicIdentity === 'desconhecido' ||
    !author.nationality ||
    normalizeText(author.nationality) === 'desconhecido' ||
    author.continent === 'Desconhecido' ||
    !author.originalLanguage ||
    normalizeText(author.originalLanguage) === 'desconhecido'
  );
}

function toDistribution(
  counts: Map<string, number>,
  total: number,
  labelMap?: Record<string, string>,
  sortAlphabetically = false
): DistributionItem[] {
  const entries = Array.from(counts.entries()).map(([key, count]) => ({
    key,
    label: labelMap?.[key] ?? key,
    count,
    percentage: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
  }));

  if (sortAlphabetically) {
    return entries.sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  }
  return entries.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'pt-BR'));
}

export function getAuthorNames(book: Book, authorsById: Map<string, Author>): string {
  if (!book.authorIds.length) return 'Autor não informado';
  return book.authorIds
    .map((id) => authorsById.get(id)?.name ?? 'Autor desconhecido')
    .join(', ');
}

export function getShelfLocationLabel(
  book: Book,
  bookcases: Bookcase[]
): string {
  if (!book.bookcaseId || !book.shelfId) return 'Sem localização';
  const bc = bookcases.find((item) => item.id === book.bookcaseId);
  if (!bc) return 'Sem localização';
  const shelf = bc.shelves.find((s) => s.id === book.shelfId);
  if (!shelf) return bc.code;
  return `${bc.code} · P${shelf.number}`;
}

export function computeDuplicateGroups(
  books: Book[]
): Array<{ workKey: string; title: string; books: Book[] }> {
  const groups = new Map<string, Book[]>();
  for (const book of books) {
    const key = book.workKey || normalizeText(book.title);
    const list = groups.get(key) ?? [];
    list.push(book);
    groups.set(key, list);
  }
  return Array.from(groups.entries())
    .filter(([, list]) => list.length > 1)
    .map(([workKey, list]) => ({
      workKey,
      title: list[0].title,
      books: list,
    }))
    .sort((a, b) => b.books.length - a.books.length || a.title.localeCompare(b.title, 'pt-BR'));
}

export function computeAnalytics(
  books: Book[],
  authors: Author[],
  seriesList: Series[],
  bookcases: Bookcase[],
  copies: Copy[] = []
): CollectionAnalytics {
  const authorsById = new Map<string, Author>(authors.map((a) => [a.id, a]));
  const copiesById = new Map<string, Copy>(copies.map((c) => [c.id, c]));

  // 1. Overview
  const distinctWorkKeys = new Set(books.map((b) => b.workKey || normalizeText(b.title)));
  const activeAuthorIds = new Set<string>();
  const activeSeriesIds = new Set<string>();
  let totalPages = 0;
  let readPages = 0;
  let readCopiesCount = 0;

  for (const book of books) {
    book.authorIds.forEach((id) => activeAuthorIds.add(id));
    if (book.seriesId) activeSeriesIds.add(book.seriesId);
    totalPages += Math.max(0, book.pages || 0);
    if (book.status === 'lido') {
      readCopiesCount += 1;
      readPages += Math.max(0, book.pages || 0);
    } else if (book.status === 'lendo' || book.status === 'relendo' || book.status === 'pausado') {
      readPages += Math.min(Math.max(0, book.pagesRead || 0), Math.max(0, book.pages || 0));
    }
  }

  const overview: OverviewMetrics = {
    totalPhysicalCopies: books.length,
    totalDistinctWorks: distinctWorkKeys.size,
    totalAuthors: activeAuthorIds.size,
    totalSeries: Math.max(seriesList.length, activeSeriesIds.size),
    totalPages,
    readPages,
    readCopiesCount,
    percentRead: books.length > 0 ? Math.round((readCopiesCount / books.length) * 1000) / 10 : 0,
  };

  // 2. Status de leitura
  const statusCounts: Record<ReadingStatus, number> = {
    lido: 0,
    nao_lido: 0,
    lendo: 0,
    relendo: 0,
    pausado: 0,
    abandonado: 0,
  };
  for (const book of books) {
    statusCounts[book.status] = (statusCounts[book.status] ?? 0) + 1;
  }
  const statusOrder: ReadingStatus[] = [
    'lido',
    'lendo',
    'relendo',
    'nao_lido',
    'pausado',
    'abandonado',
  ];
  const status: StatusMetrics = {
    counts: statusCounts,
    items: statusOrder.map((s) => ({
      status: s,
      label: READING_STATUS_LABELS[s],
      count: statusCounts[s],
      percentage: books.length > 0 ? Math.round((statusCounts[s] / books.length) * 1000) / 10 : 0,
    })),
  };

  // 3. Minhas estantes
  const shelfLookup = new Map<string, { bookcaseId: string }>();
  for (const bc of bookcases) {
    for (const sh of bc.shelves) {
      shelfLookup.set(sh.id, { bookcaseId: bc.id });
    }
  }

  const countsByShelf = new Map<string, number>();
  const unassignedBooks: Book[] = [];
  for (const book of books) {
    if (book.shelfId && shelfLookup.has(book.shelfId)) {
      countsByShelf.set(book.shelfId, (countsByShelf.get(book.shelfId) ?? 0) + 1);
    } else {
      unassignedBooks.push(book);
    }
  }

  let totalShelves = 0;
  let totalCapacity = 0;
  let totalPlaced = 0;
  const summaries: BookcaseSummary[] = bookcases.map((bc) => {
    const shelfCounts: Record<string, number> = {};
    let bcBooks = 0;
    let bcCap = 0;
    for (const sh of bc.shelves) {
      const c = countsByShelf.get(sh.id) ?? 0;
      shelfCounts[sh.id] = c;
      bcBooks += c;
      bcCap += sh.capacity;
    }
    totalShelves += bc.shelves.length;
    totalCapacity += bcCap;
    totalPlaced += bcBooks;
    return {
      bookcase: bc,
      bookCount: bcBooks,
      shelfCount: bc.shelves.length,
      totalCapacity: bcCap,
      availableSpace: Math.max(0, bcCap - bcBooks),
      occupancyPct: bcCap > 0 ? Math.round((bcBooks / bcCap) * 1000) / 10 : 0,
      shelfCounts,
    };
  });

  const shelves: ShelvesMetrics = {
    totalBookcases: bookcases.length,
    totalShelves,
    totalCapacity,
    totalPlaced,
    availableSpace: Math.max(0, totalCapacity - totalPlaced),
    unassignedBooks,
    summaries,
  };

  // 4. Diversidade do acervo (based on authors present in collection, or all cataloged authors if empty)
  const ownedAuthors = authors.filter((a) => activeAuthorIds.has(a.id));
  const readAuthorIds = new Set<string>();
  for (const book of books) {
    if (book.status === 'lido' || book.status === 'relendo') {
      book.authorIds.forEach((id) => readAuthorIds.add(id));
    }
  }

  const genderMap = new Map<AuthorGender, number>();
  const ethnicMap = new Map<EthnicIdentity, number>();
  const nationalityMap = new Map<string, number>();
  const continentMap = new Map<Continent, number>();
  const authorLanguageMap = new Map<string, number>();

  let brazilian = 0;
  let foreign = 0;
  let unknownNat = 0;
  let unknownFieldCount = 0;
  const totalCheckedFields = ownedAuthors.length * 5; // gender, ethnic, nationality, continent, language
  const authorsWithIncompleteInfo: Author[] = [];

  for (const author of ownedAuthors) {
    genderMap.set(author.gender, (genderMap.get(author.gender) ?? 0) + 1);
    ethnicMap.set(author.ethnicIdentity, (ethnicMap.get(author.ethnicIdentity) ?? 0) + 1);

    const natNorm = normalizeText(author.nationality || 'desconhecido');
    const natLabel = !author.nationality || natNorm === 'desconhecido' ? 'Não informado' : author.nationality;
    nationalityMap.set(natLabel, (nationalityMap.get(natLabel) ?? 0) + 1);

    if (natLabel === 'Não informado') {
      unknownNat += 1;
    } else if (natNorm === 'brasil' || natNorm === 'brasileira' || natNorm === 'brasileiro') {
      brazilian += 1;
    } else {
      foreign += 1;
    }

    continentMap.set(author.continent, (continentMap.get(author.continent) ?? 0) + 1);

    const langNorm = normalizeText(author.originalLanguage || 'desconhecido');
    const langLabel = !author.originalLanguage || langNorm === 'desconhecido' ? 'Não informado' : author.originalLanguage;
    authorLanguageMap.set(langLabel, (authorLanguageMap.get(langLabel) ?? 0) + 1);

    if (author.gender === 'desconhecido') unknownFieldCount += 1;
    if (author.ethnicIdentity === 'desconhecido') unknownFieldCount += 1;
    if (natLabel === 'Não informado') unknownFieldCount += 1;
    if (author.continent === 'Desconhecido') unknownFieldCount += 1;
    if (langLabel === 'Não informado') unknownFieldCount += 1;

    if (isAuthorIncomplete(author)) {
      authorsWithIncompleteInfo.push(author);
    }
  }

  const ownedTotal = ownedAuthors.length;
  const readOwnedCount = ownedAuthors.filter((a) => readAuthorIds.has(a.id)).length;

  const diversity: DiversityMetrics = {
    gender: toDistribution(genderMap, ownedTotal, GENDER_LABELS),
    ethnicIdentity: toDistribution(ethnicMap, ownedTotal, ETHNIC_LABELS),
    nationalities: toDistribution(nationalityMap, ownedTotal),
    continents: toDistribution(continentMap, ownedTotal),
    brazilianVsForeign: {
      brazilian,
      foreign,
      unknown: unknownNat,
      brazilianPct: ownedTotal > 0 ? Math.round((brazilian / ownedTotal) * 1000) / 10 : 0,
      foreignPct: ownedTotal > 0 ? Math.round((foreign / ownedTotal) * 1000) / 10 : 0,
      unknownPct: ownedTotal > 0 ? Math.round((unknownNat / ownedTotal) * 1000) / 10 : 0,
    },
    originalLanguages: toDistribution(authorLanguageMap, ownedTotal),
    ownedVsReadAuthors: {
      ownedCount: ownedTotal,
      readCount: readOwnedCount,
      unreadOnlyCount: Math.max(0, ownedTotal - readOwnedCount),
      readPct: ownedTotal > 0 ? Math.round((readOwnedCount / ownedTotal) * 1000) / 10 : 0,
    },
    unknownInfoPct:
      totalCheckedFields > 0
        ? Math.round((unknownFieldCount / totalCheckedFields) * 1000) / 10
        : 0,
    authorsWithIncompleteInfo,
  };

  // 5. Perfil literário
  const genreMap = new Map<string, number>();
  const subgenreMap = new Map<string, number>();
  const publisherMap = new Map<string, number>();
  const themeMap = new Map<string, number>();
  const decadeMap = new Map<string, number>();
  const authorPresence = new Map<string, number>();
  const authorRead = new Map<string, number>();
  let standaloneCount = 0;
  let seriesCount = 0;

  for (const book of books) {
    const g = book.genre?.trim() || 'Sem classificação';
    genreMap.set(g, (genreMap.get(g) ?? 0) + 1);

    if (book.subgenre?.trim()) {
      subgenreMap.set(book.subgenre.trim(), (subgenreMap.get(book.subgenre.trim()) ?? 0) + 1);
    }

    const pub = book.publisher?.trim() || 'Não informada';
    publisherMap.set(pub, (publisherMap.get(pub) ?? 0) + 1);

    for (const theme of book.themes) {
      if (theme.trim()) {
        themeMap.set(theme.trim(), (themeMap.get(theme.trim()) ?? 0) + 1);
      }
    }

    if (book.seriesId) {
      seriesCount += 1;
    } else {
      standaloneCount += 1;
    }

    if (book.publicationYear && book.publicationYear > 0) {
      const decade = `${Math.floor(book.publicationYear / 10) * 10}s`;
      decadeMap.set(decade, (decadeMap.get(decade) ?? 0) + 1);
    } else {
      decadeMap.set('N/I', (decadeMap.get('N/I') ?? 0) + 1);
    }

    for (const aid of book.authorIds) {
      authorPresence.set(aid, (authorPresence.get(aid) ?? 0) + 1);
      if (book.status === 'lido' || book.status === 'relendo') {
        authorRead.set(aid, (authorRead.get(aid) ?? 0) + 1);
      }
    }
  }

  const topAuthorsPresent = Array.from(authorPresence.entries())
    .map(([authorId, count]) => ({
      authorId,
      name: authorsById.get(authorId)?.name ?? 'Autor desconhecido',
      count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'))
    .slice(0, 6);

  const topAuthorsRead = Array.from(authorRead.entries())
    .map(([authorId, count]) => ({
      authorId,
      name: authorsById.get(authorId)?.name ?? 'Autor desconhecido',
      count,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'))
    .slice(0, 6);

  const decadesSorted = toDistribution(decadeMap, books.length).sort((a, b) => {
    if (a.key === 'N/I') return 1;
    if (b.key === 'N/I') return -1;
    return parseInt(a.key, 10) - parseInt(b.key, 10);
  });

  const literaryProfile: LiteraryProfileMetrics = {
    genres: toDistribution(genreMap, books.length),
    subgenres: toDistribution(subgenreMap, books.length),
    topAuthorsPresent,
    topAuthorsRead,
    publishers: toDistribution(publisherMap, books.length),
    themes: toDistribution(themeMap, books.length),
    standaloneVsSeries: {
      standaloneCount,
      seriesCount,
      standalonePct: books.length > 0 ? Math.round((standaloneCount / books.length) * 1000) / 10 : 0,
      seriesPct: books.length > 0 ? Math.round((seriesCount / books.length) * 1000) / 10 : 0,
    },
    decades: decadesSorted,
  };

  // 6. Séries e coleções
  const allSummaries: SeriesSummary[] = seriesList.map((s) => {
    const ownedBooks = books
      .filter((b) => b.seriesId === s.id)
      .sort((a, b) => (a.seriesVolume ?? 999) - (b.seriesVolume ?? 999));

    const ownedVolSet = new Set<number>();
    let readCount = 0;
    let hasActiveRead = false;
    for (const b of ownedBooks) {
      if (b.seriesVolume && b.seriesVolume > 0) ownedVolSet.add(b.seriesVolume);
      if (b.status === 'lido' || b.status === 'relendo') readCount += 1;
      if (b.status === 'lendo' || b.status === 'pausado' || b.status === 'relendo') {
        hasActiveRead = true;
      }
    }

    const ownedVolumes = Array.from(ownedVolSet).sort((a, b) => a - b);
    const missingVolumes: number[] = [];
    for (let v = 1; v <= s.totalPublishedVolumes; v += 1) {
      if (!ownedVolSet.has(v)) missingVolumes.push(v);
    }

    const isOngoing = s.status === 'em_andamento';
    const isComplete = !isOngoing && missingVolumes.length === 0 && ownedVolumes.length > 0;
    const isIncomplete = !isComplete && missingVolumes.length > 0;
    const isStartedNotFinished =
      (readCount > 0 || hasActiveRead) && readCount < s.totalPublishedVolumes;

    const classification: 'completa' | 'incompleta' | 'em_andamento' = isComplete
      ? 'completa'
      : isOngoing
      ? 'em_andamento'
      : 'incompleta';

    return {
      series: s,
      ownedVolumes,
      missingVolumes,
      ownedBooks,
      readCount,
      isComplete,
      isIncomplete,
      isOngoing,
      isStartedNotFinished,
      classification,
    };
  });

  const series: SeriesMetrics = {
    complete: allSummaries.filter((s) => s.isComplete),
    incomplete: allSummaries.filter((s) => s.missingVolumes.length > 0),
    ongoing: allSummaries.filter((s) => s.isOngoing),
    totalMissingVolumes: allSummaries.reduce((acc, s) => acc + s.missingVolumes.length, 0),
    startedNotFinished: allSummaries.filter((s) => s.isStartedNotFinished),
    allSummaries,
  };

  // 7. Aquisições
  let comprado = 0;
  let recebido = 0;
  let presente = 0;
  const yearMap = new Map<string, number>();
  const monthMap = new Map<string, number>();
  const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  for (const book of books) {
    if (book.acquisitionType === 'comprado') comprado += 1;
    else if (book.acquisitionType === 'recebido') recebido += 1;
    else presente += 1;

    if (book.acquisitionDate && book.acquisitionDate.length >= 7) {
      const y = book.acquisitionDate.slice(0, 4);
      const mKey = book.acquisitionDate.slice(0, 7);
      yearMap.set(y, (yearMap.get(y) ?? 0) + 1);
      monthMap.set(mKey, (monthMap.get(mKey) ?? 0) + 1);
    }
  }

  const duplicateGroups = computeDuplicateGroups(books);
  const duplicateExtrasCount = duplicateGroups.reduce((acc, g) => acc + (g.books.length - 1), 0);
  const declutterBooks = books.filter((b) => b.forDeclutter);

  const byYear = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => a.year.localeCompare(b.year));

  const byMonth = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([monthKey, count]) => {
      const [y, m] = monthKey.split('-');
      const mIdx = Math.max(0, Math.min(11, parseInt(m, 10) - 1));
      return { monthKey, label: `${monthNames[mIdx]}/${y.slice(2)}`, count };
    });

  const acquisitions: AcquisitionMetrics = {
    comprado,
    recebido,
    presente,
    duplicateGroups,
    duplicateExtrasCount,
    declutterBooks,
    byYear,
    byMonth,
  };

  // 8. Conteúdos e parcerias
  const receivedFromPublishers = books.filter(
    (b) => b.isPartnership || b.acquisitionType === 'recebido'
  );
  const pendingPartnershipReads = books.filter(
    (b) =>
      b.isPartnership &&
      (b.status === 'nao_lido' || b.status === 'lendo' || b.status === 'pausado')
  );
  const pendingReviews = books.filter(
    (b) => b.reviewStatus === 'pendente' || b.reviewStatus === 'rascunho'
  );
  const reviewed = books.filter((b) => b.reviewStatus === 'publicada');
  const contentPotential = books.filter((b) => b.contentPotential !== 'nenhum');

  const content: ContentMetrics = {
    receivedFromPublishers,
    pendingPartnershipReads,
    pendingReviews,
    reviewed,
    contentPotential,
  };

  // 9. Pendências de organização (3 níveis distintos, 1 linha agrupada por exemplar)
  const missingCover = books.filter((b) => !b.hasCover);
  const missingClassification = books.filter((b) => !b.genre?.trim());
  const missingLocation = unassignedBooks;
  const awaitingReview = books.filter((b) => b.awaitingReview);

  const duplicateBookIds = new Set<string>();
  for (const group of duplicateGroups) {
    for (const b of group.books) {
      duplicateBookIds.add(b.id);
    }
  }

  const unassignedIdSet = new Set(unassignedBooks.map((b) => b.id));
  const groupedCopies: PendingCopyRow[] = [];

  for (const book of books) {
    const corrections: PendingReason[] = [];
    const bibliographicGaps: PendingReason[] = [];
    const optionalSuggestions: PendingReason[] = [];

    // Nível 1: Problemas que precisam de correção (obrigatórios)
    if (book.awaitingReview) {
      corrections.push({
        code: 'awaiting_review',
        tier: 'correcao',
        label: 'Aguardando revisão (ISBN/cadastro)',
      });
    }
    if (unassignedIdSet.has(book.id)) {
      corrections.push({
        code: 'missing_location',
        tier: 'correcao',
        label: 'Sem localização física',
      });
    }
    if (!book.title?.trim()) {
      corrections.push({
        code: 'missing_title',
        tier: 'correcao',
        label: 'Sem título',
      });
    }

    // Nível 2: Informações bibliográficas incompletas
    if (!book.genre?.trim()) {
      bibliographicGaps.push({
        code: 'missing_classification',
        tier: 'bibliografico',
        label: 'Sem gênero/classificação',
      });
    }
    const hasValidAuthor =
      book.authorIds.length > 0 &&
      book.authorIds.some((id) => {
        const a = authorsById.get(id);
        if (!a || !a.name.trim()) return false;
        const norm = normalizeText(a.name);
        return norm !== 'autor nao informado' && norm !== 'autor desconhecido';
      });
    if (!hasValidAuthor) {
      bibliographicGaps.push({
        code: 'missing_author',
        tier: 'bibliografico',
        label: 'Autor não informado',
      });
    }
    const normPublisher = normalizeText(book.publisher || '');
    if (
      !normPublisher ||
      normPublisher === 'nao informada' ||
      normPublisher === 'editora nao informada'
    ) {
      bibliographicGaps.push({
        code: 'missing_publisher',
        tier: 'bibliografico',
        label: 'Sem editora',
      });
    }
    if (!book.publicationYear || book.publicationYear <= 0) {
      bibliographicGaps.push({
        code: 'missing_year',
        tier: 'bibliografico',
        label: 'Sem ano de publicação',
      });
    }
    if (!book.pages || book.pages <= 0) {
      bibliographicGaps.push({
        code: 'missing_pages',
        tier: 'bibliografico',
        label: 'Sem nº de páginas',
      });
    }

    // Nível 3: Sugestões opcionais de enriquecimento (nunca obrigatórias)
    if (!book.hasCover) {
      optionalSuggestions.push({
        code: 'missing_cover',
        tier: 'opcional',
        label: 'Sem capa',
      });
    }
    const copyEntity = copiesById.get(book.id);
    if (copyEntity && !copyEntity.spineThicknessMm) {
      optionalSuggestions.push({
        code: 'missing_physical_dimensions',
        tier: 'opcional',
        label: 'Sem medidas físicas',
      });
    }
    if (duplicateBookIds.has(book.id)) {
      optionalSuggestions.push({
        code: 'optional_duplicate_check',
        tier: 'opcional',
        label: 'Mais de um exemplar da mesma obra',
      });
    }

    const allReasons = [...corrections, ...bibliographicGaps, ...optionalSuggestions];
    if (allReasons.length > 0) {
      const highestTier: PendingTier =
        corrections.length > 0
          ? 'correcao'
          : bibliographicGaps.length > 0
            ? 'bibliografico'
            : 'opcional';
      groupedCopies.push({
        book,
        highestTier,
        corrections,
        bibliographicGaps,
        optionalSuggestions,
        allReasons,
      });
    }
  }

  const tierRank: Record<PendingTier, number> = {
    correcao: 0,
    bibliografico: 1,
    opcional: 2,
  };
  groupedCopies.sort(
    (a, b) =>
      tierRank[a.highestTier] - tierRank[b.highestTier] ||
      b.corrections.length - a.corrections.length ||
      b.bibliographicGaps.length - a.bibliographicGaps.length ||
      a.book.title.localeCompare(b.book.title, 'pt-BR')
  );

  const correctionRows = groupedCopies.filter((row) => row.corrections.length > 0);
  const bibliographicRows = groupedCopies.filter((row) => row.bibliographicGaps.length > 0);
  const optionalRows = groupedCopies.filter((row) => row.optionalSuggestions.length > 0);
  const optionalAuthors = authorsWithIncompleteInfo;

  const mandatoryCount = correctionRows.length;
  const bibliographicCount = bibliographicRows.length;
  const optionalCount = optionalRows.length + optionalAuthors.length;
  // Pendências obrigatórias nunca são infladas por capa, medidas físicas, biografia ou diversidade
  const totalPendingItems = mandatoryCount;

  const pending: PendingMetrics = {
    missingCover,
    missingClassification,
    missingLocation,
    incompleteAuthors: authorsWithIncompleteInfo,
    possibleDuplicates: duplicateGroups,
    awaitingReview,
    groupedCopies,
    correctionRows,
    bibliographicRows,
    optionalRows,
    optionalAuthors,
    mandatoryCount,
    bibliographicCount,
    optionalCount,
    totalPendingItems,
  };

  // 10. Atividade recente
  const latestRegistered = [...books]
    .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
    .slice(0, 6);
  const currentReadings = books
    .filter((b) => b.status === 'lendo' || b.status === 'relendo')
    .sort((a, b) => b.pagesRead / Math.max(1, b.pages) - a.pagesRead / Math.max(1, a.pages));
  const latestFinished = books
    .filter((b) => b.status === 'lido' && b.finishedAt)
    .sort((a, b) => (b.finishedAt ?? '').localeCompare(a.finishedAt ?? ''))
    .slice(0, 5);
  const latestAcquisitions = [...books]
    .sort((a, b) => (b.acquisitionDate || '').localeCompare(a.acquisitionDate || ''))
    .slice(0, 5);

  const recent: RecentActivityMetrics = {
    latestRegistered,
    currentReadings,
    latestFinished,
    latestAcquisitions,
  };

  return {
    overview,
    status,
    shelves,
    diversity,
    literaryProfile,
    series,
    acquisitions,
    content,
    pending,
    recent,
  };
}

export interface RandomDrawCriteria {
  unreadOnly: boolean;
  genre: string;
  maxPages: number | null;
  partnershipOnly: boolean;
  bookcaseId: string;
  format: 'todos' | 'unicos' | 'series';
}

export function filterBooksForDraw(books: Book[], criteria: RandomDrawCriteria): Book[] {
  return books.filter((b) => {
    if (b.forDeclutter) return false;
    if (criteria.unreadOnly && b.status !== 'nao_lido') return false;
    if (criteria.genre && b.genre !== criteria.genre) return false;
    if (criteria.maxPages && b.pages > criteria.maxPages) return false;
    if (criteria.partnershipOnly && !b.isPartnership) return false;
    if (criteria.bookcaseId && b.bookcaseId !== criteria.bookcaseId) return false;
    if (criteria.format === 'unicos' && b.seriesId) return false;
    if (criteria.format === 'series' && !b.seriesId) return false;
    return true;
  });
}

export interface ParsedBulkRow {
  lineNumber: number;
  title: string;
  authorName: string;
  isbn: string;
  publisher: string;
  publicationYear: number | null;
  pages: number;
  genre: string;
  status: ReadingStatus;
  acquisitionType: 'comprado' | 'recebido' | 'presente';
  isDuplicate: boolean;
  error?: string;
}

const VALID_STATUS_MAP: Record<string, ReadingStatus> = {
  lido: 'lido',
  lidos: 'lido',
  'nao lido': 'nao_lido',
  'não lido': 'nao_lido',
  nao_lido: 'nao_lido',
  lendo: 'lendo',
  relendo: 'relendo',
  pausado: 'pausado',
  abandonado: 'abandonado',
};

export function parseBulkCsv(
  rawText: string,
  existingBooks: Book[]
): ParsedBulkRow[] {
  const existingKeys = new Set(existingBooks.map((b) => b.workKey));
  const existingIsbns = new Set(
    existingBooks.map((b) => normalizeIsbn(b.isbn ?? '')).filter((code) => code.length >= 10)
  );
  const seenInBatch = new Set<string>();
  const seenIsbnsInBatch = new Set<string>();
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((line, index) => {
    const delimiter = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
    const cols = line.split(delimiter).map((c) => c.trim());
    const [
      title = '',
      authorName = '',
      isbn = '',
      publisher = '',
      yearStr = '',
      pagesStr = '',
      genre = '',
      statusStr = '',
      acqStr = '',
    ] = cols;

    if (!title) {
      return {
        lineNumber: index + 1,
        title: '',
        authorName,
        isbn,
        publisher,
        publicationYear: null,
        pages: 0,
        genre,
        status: 'nao_lido',
        acquisitionType: 'comprado',
        isDuplicate: false,
        error: 'Título obrigatório ausente',
      };
    }

    const cleanIsbn = normalizeIsbn(isbn);
    const workKey = buildWorkKey(title, authorName);
    const isIsbnDup =
      cleanIsbn.length >= 10 &&
      (existingIsbns.has(cleanIsbn) || seenIsbnsInBatch.has(cleanIsbn));
    const isWorkDup = existingKeys.has(workKey) || seenInBatch.has(workKey);
    const isDuplicate = isIsbnDup || isWorkDup;
    seenInBatch.add(workKey);
    if (cleanIsbn.length >= 10) seenIsbnsInBatch.add(cleanIsbn);

    const parsedYear = parseInt(yearStr, 10);
    const parsedPages = parseInt(pagesStr, 10);
    const statusKey = normalizeText(statusStr);
    const status: ReadingStatus = VALID_STATUS_MAP[statusKey] ?? VALID_STATUS_MAP[statusStr.toLowerCase()] ?? 'nao_lido';
    const acqNorm = normalizeText(acqStr);
    const acquisitionType: 'comprado' | 'recebido' | 'presente' =
      acqNorm === 'recebido' || acqNorm === 'parceria'
        ? 'recebido'
        : acqNorm === 'presente'
        ? 'presente'
        : 'comprado';

    return {
      lineNumber: index + 1,
      title,
      authorName: authorName || 'Autor não informado',
      isbn: cleanIsbn,
      publisher: publisher || 'Não informada',
      publicationYear: Number.isFinite(parsedYear) && parsedYear > 1400 ? parsedYear : null,
      pages: Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : 0,
      genre: genre.trim(),
      status,
      acquisitionType,
      isDuplicate,
    };
  });
}

export function formatNumberBR(value: number): string {
  return value.toLocaleString('pt-BR');
}

export function formatPercentBR(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}
