import {
  ArcoCategory,
  Author,
  Book,
  Continent,
  LibraryState,
  ReadingStatus,
  Series,
} from '../types/library';
import { normalizeText } from './analytics';

export type ConnectionAxis =
  | 'todos'
  | 'autor'
  | 'tematica'
  | 'genero'
  | 'editora'
  | 'origem'
  | 'decada'
  | 'serie';

export interface ConnectionReason {
  axis: Exclude<ConnectionAxis, 'todos'>;
  label: string;
  weight: number;
}

export interface BookConnection {
  book: Book;
  score: number;
  reasons: ConnectionReason[];
}

export function getBookDecade(year: number | null): string | null {
  if (!year || year <= 0) return null;
  return `${Math.floor(year / 10) * 10}s`;
}

export function getBookContinents(book: Book, authorsById: Map<string, Author>): Continent[] {
  const set = new Set<Continent>();
  for (const aid of book.authorIds) {
    const author = authorsById.get(aid);
    if (author && author.continent && author.continent !== 'Desconhecido') {
      set.add(author.continent);
    }
  }
  return Array.from(set);
}

export function computeBookConnections(
  seedBook: Book,
  books: Book[],
  authorsById: Map<string, Author>,
  seriesById: Map<string, Series>,
  axis: ConnectionAxis = 'todos',
  limit = 14
): BookConnection[] {
  const seedThemes = new Map(seedBook.themes.map((t) => [normalizeText(t), t]));
  const seedGenreNorm = normalizeText(seedBook.genre || '');
  const seedSubgenreNorm = normalizeText(seedBook.subgenre || '');
  const seedPublisherNorm = normalizeText(seedBook.publisher || '');
  const seedLanguageNorm = normalizeText(seedBook.originalLanguage || '');
  const seedDecade = getBookDecade(seedBook.publicationYear);
  const seedContinents = new Set(getBookContinents(seedBook, authorsById));
  const seedAuthors = new Set(seedBook.authorIds);

  const connections: BookConnection[] = [];

  for (const candidate of books) {
    if (candidate.id === seedBook.id) continue;
    // Skip exact same work copy unless comparing via another axis isn't needed; still show different editions gently
    const reasons: ConnectionReason[] = [];

    if (axis === 'todos' || axis === 'serie') {
      if (seedBook.seriesId && candidate.seriesId === seedBook.seriesId) {
        const sName = seriesById.get(seedBook.seriesId)?.name ?? 'Mesma série';
        reasons.push({ axis: 'serie', label: `Série: ${sName}`, weight: 6 });
      }
    }

    if (axis === 'todos' || axis === 'autor') {
      const sharedAuthors = candidate.authorIds.filter((id) => seedAuthors.has(id));
      for (const aid of sharedAuthors) {
        const authorName = authorsById.get(aid)?.name ?? 'Mesmo autor';
        reasons.push({ axis: 'autor', label: `Autoria: ${authorName}`, weight: 5 });
      }
    }

    if (axis === 'todos' || axis === 'tematica') {
      for (const theme of candidate.themes) {
        const norm = normalizeText(theme);
        if (norm && seedThemes.has(norm)) {
          reasons.push({ axis: 'tematica', label: `Tema: ${seedThemes.get(norm)}`, weight: 4 });
        }
      }
    }

    if (axis === 'todos' || axis === 'genero') {
      const candSubNorm = normalizeText(candidate.subgenre || '');
      if (seedSubgenreNorm && candSubNorm && seedSubgenreNorm === candSubNorm) {
        reasons.push({ axis: 'genero', label: `Subgênero: ${candidate.subgenre}`, weight: 3.5 });
      } else if (seedGenreNorm && normalizeText(candidate.genre || '') === seedGenreNorm) {
        reasons.push({ axis: 'genero', label: `Gênero: ${candidate.genre}`, weight: 2.5 });
      }
    }

    if (axis === 'todos' || axis === 'origem') {
      const candLangNorm = normalizeText(candidate.originalLanguage || '');
      const candContinents = getBookContinents(candidate, authorsById);
      const sharedContinent = candContinents.find((c) => seedContinents.has(c));
      if (sharedContinent) {
        reasons.push({ axis: 'origem', label: `Região: ${sharedContinent}`, weight: 2 });
      }
      if (seedLanguageNorm && candLangNorm && seedLanguageNorm === candLangNorm) {
        reasons.push({ axis: 'origem', label: `Idioma: ${candidate.originalLanguage}`, weight: 1.5 });
      }
    }

    if (axis === 'todos' || axis === 'editora') {
      const candPubNorm = normalizeText(candidate.publisher || '');
      if (
        seedPublisherNorm &&
        seedPublisherNorm !== 'nao informada' &&
        candPubNorm === seedPublisherNorm
      ) {
        reasons.push({ axis: 'editora', label: `Editora: ${candidate.publisher}`, weight: 2 });
      }
    }

    if (axis === 'todos' || axis === 'decada') {
      const candDecade = getBookDecade(candidate.publicationYear);
      if (seedDecade && candDecade && seedDecade === candDecade) {
        reasons.push({ axis: 'decada', label: `Década: ${seedDecade}`, weight: 1.5 });
      }
    }

    if (reasons.length > 0) {
      const score = reasons.reduce((acc, r) => acc + r.weight, 0);
      connections.push({
        book: candidate,
        score: Math.round(score * 10) / 10,
        reasons,
      });
    }
  }

  return connections
    .sort((a, b) => b.score - a.score || a.book.title.localeCompare(b.book.title, 'pt-BR'))
    .slice(0, limit);
}

export interface DiscoveryFilters {
  status?: ReadingStatus | 'todos';
  genre?: string;
  continent?: Continent | '';
  bookcaseId?: string;
}

export interface DiscoveryPath {
  id: string;
  title: string;
  description: string;
  books: Book[];
}

export function computeDiscoveryPaths(
  books: Book[],
  authorsById: Map<string, Author>,
  seriesList: Series[],
  filters: DiscoveryFilters
): DiscoveryPath[] {
  const pool = books.filter((b) => {
    if (filters.status && filters.status !== 'todos' && b.status !== filters.status) return false;
    if (filters.genre && b.genre !== filters.genre) return false;
    if (filters.bookcaseId && b.bookcaseId !== filters.bookcaseId) return false;
    if (filters.continent) {
      const continents = getBookContinents(b, authorsById);
      if (!continents.includes(filters.continent)) return false;
    }
    return true;
  });

  // 1. Unread books from authors already read and rated >= 4
  const lovedAuthorIds = new Set<string>();
  for (const b of books) {
    if (b.status === 'lido' && (b.rating ?? 0) >= 4) {
      b.authorIds.forEach((id) => lovedAuthorIds.add(id));
    }
  }
  const byLovedAuthors = pool.filter(
    (b) => b.status === 'nao_lido' && !b.forDeclutter && b.authorIds.some((id) => lovedAuthorIds.has(id))
  );

  // 2. Same theme across different countries / continents from books already read
  const readThemes = new Map<string, Set<string>>();
  for (const b of books) {
    if (b.status === 'lido') {
      const nats = b.authorIds
        .map((id) => normalizeText(authorsById.get(id)?.nationality ?? ''))
        .filter((n) => n && n !== 'desconhecido');
      for (const theme of b.themes) {
        const key = normalizeText(theme);
        if (!key) continue;
        const set = readThemes.get(key) ?? new Set<string>();
        nats.forEach((n) => set.add(n));
        readThemes.set(key, set);
      }
    }
  }
  const crossBorderThemes = pool.filter((b) => {
    if (b.status !== 'nao_lido' || b.forDeclutter) return false;
    const bookNats = b.authorIds
      .map((id) => normalizeText(authorsById.get(id)?.nationality ?? ''))
      .filter((n) => n && n !== 'desconhecido');
    if (bookNats.length === 0) return false;
    return b.themes.some((theme) => {
      const readNats = readThemes.get(normalizeText(theme));
      if (!readNats || readNats.size === 0) return false;
      return bookNats.some((n) => !readNats.has(n));
    });
  });

  // 3. Books from least-represented decades in reading history
  const readDecadeCount = new Map<string, number>();
  for (const b of books) {
    const dec = getBookDecade(b.publicationYear);
    if (!dec) continue;
    if (b.status === 'lido') {
      readDecadeCount.set(dec, (readDecadeCount.get(dec) ?? 0) + 1);
    } else if (!readDecadeCount.has(dec)) {
      readDecadeCount.set(dec, 0);
    }
  }
  const rareDecades = pool
    .filter((b) => {
      const dec = getBookDecade(b.publicationYear);
      if (!dec || b.forDeclutter) return false;
      return (readDecadeCount.get(dec) ?? 0) <= 1;
    })
    .sort((a, b) => (a.publicationYear ?? 9999) - (b.publicationYear ?? 9999));

  // 4. Next unread volume of started series
  const nextSeriesVolumes: Book[] = [];
  for (const s of seriesList) {
    const sBooks = books
      .filter((b) => b.seriesId === s.id)
      .sort((a, b) => (a.seriesVolume ?? 999) - (b.seriesVolume ?? 999));
    const hasRead = sBooks.some((b) => b.status === 'lido' || b.status === 'relendo');
    if (!hasRead) continue;
    const nextUnread = sBooks.find((b) => b.status === 'nao_lido' || b.status === 'pausado');
    if (nextUnread && pool.some((p) => p.id === nextUnread.id)) {
      nextSeriesVolumes.push(nextUnread);
    }
  }

  // 5. Read books still missing a personal rating
  const readUnrated = pool.filter((b) => b.status === 'lido' && !b.rating);

  return [
    {
      id: 'autores-favoritos',
      title: 'Não lidos de autores bem avaliados',
      description: 'Obras ainda não lidas de autores com nota 4 ou 5 em suas leituras anteriores.',
      books: byLovedAuthors,
    },
    {
      id: 'pontes-culturais',
      title: 'Mesma temática, novas origens',
      description: 'Livros que dialogam com temas já lidos, mas escritos a partir de outros países.',
      books: crossBorderThemes,
    },
    {
      id: 'decadas-pouco-lidas',
      title: 'Décadas menos exploradas',
      description: 'Títulos de períodos com pouca presença entre os livros já concluídos.',
      books: rareDecades,
    },
    {
      id: 'continuar-series',
      title: 'Próximos volumes de séries iniciadas',
      description: 'Continuação direta de coleções em que pelo menos um volume já foi lido.',
      books: nextSeriesVolumes,
    },
    {
      id: 'lidos-sem-nota',
      title: 'Lidos aguardando avaliação',
      description: 'Livros finalizados que ainda não receberam nota pessoal.',
      books: readUnrated,
    },
  ];
}

export interface ArcoMatchResult {
  category: ArcoCategory;
  manualBooks: Book[];
  ruleBooks: Book[];
  allBooks: Book[];
}

export interface ArcoOverview {
  results: ArcoMatchResult[];
  classifiedBookIds: Set<string>;
  manualCount: number;
  classifiedCount: number;
  unclassifiedBooks: Book[];
  coveragePct: number;
}

export function doesBookMatchArcoRule(
  book: Book,
  category: ArcoCategory,
  authorsById: Map<string, Author>
): boolean {
  const genreNorm = normalizeText(book.genre || '');
  if (
    category.matchGenres.length > 0 &&
    genreNorm &&
    category.matchGenres.some((g) => normalizeText(g) === genreNorm)
  ) {
    return true;
  }

  const themeNorms = book.themes.map((t) => normalizeText(t)).filter(Boolean);
  if (
    category.matchThemes.length > 0 &&
    themeNorms.length > 0 &&
    category.matchThemes.some((t) => themeNorms.includes(normalizeText(t)))
  ) {
    return true;
  }

  const continents = getBookContinents(book, authorsById);
  if (
    category.matchContinents.length > 0 &&
    continents.some((c) => category.matchContinents.includes(c))
  ) {
    return true;
  }

  const langNorm = normalizeText(book.originalLanguage || '');
  if (
    category.matchLanguages.length > 0 &&
    langNorm &&
    category.matchLanguages.some((l) => normalizeText(l) === langNorm)
  ) {
    return true;
  }

  return false;
}

export function computeArcoOverview(
  books: Book[],
  authorsById: Map<string, Author>,
  categories: ArcoCategory[]
): ArcoOverview {
  const classifiedBookIds = new Set<string>();
  const manualSet = new Set<string>();

  const results: ArcoMatchResult[] = categories.map((category) => {
    const manualBooks: Book[] = [];
    const ruleBooks: Book[] = [];
    const seen = new Set<string>();

    for (const book of books) {
      if (book.arcoCode && book.arcoCode === category.code) {
        manualBooks.push(book);
        manualSet.add(book.id);
        classifiedBookIds.add(book.id);
        seen.add(book.id);
      } else if (doesBookMatchArcoRule(book, category, authorsById)) {
        ruleBooks.push(book);
        classifiedBookIds.add(book.id);
        seen.add(book.id);
      }
    }

    const allBooks = [...manualBooks, ...ruleBooks].sort((a, b) =>
      a.title.localeCompare(b.title, 'pt-BR')
    );

    return { category, manualBooks, ruleBooks, allBooks };
  });

  const unclassifiedBooks = books.filter((b) => !classifiedBookIds.has(b.id));
  const coveragePct =
    books.length > 0 ? Math.round((classifiedBookIds.size / books.length) * 1000) / 10 : 0;

  return {
    results,
    classifiedBookIds,
    manualCount: manualSet.size,
    classifiedCount: classifiedBookIds.size,
    unclassifiedBooks,
    coveragePct,
  };
}

export interface LegacyContentsSummary {
  archivedRecordsCount: number;
  booksWithEditorialDataCount: number;
  partnershipsCount: number;
  reviewsCount: number;
  potentialCount: number;
  totalPreservedCount: number;
}

export function getLegacyContentsSummary(state: LibraryState): LegacyContentsSummary {
  const archivedRecordsCount = state.legacyContents?.length ?? 0;
  let booksWithEditorialDataCount = 0;
  let partnershipsCount = 0;
  let reviewsCount = 0;
  let potentialCount = 0;

  for (const b of state.books) {
    const hasPartnership = b.isPartnership || b.acquisitionType === 'recebido';
    const hasReview = b.reviewStatus !== 'nao_aplicavel' || Boolean(b.reviewUrl?.trim());
    const hasPotential = b.contentPotential !== 'nenhum';
    if (hasPartnership) partnershipsCount += 1;
    if (hasReview) reviewsCount += 1;
    if (hasPotential) potentialCount += 1;
    if (hasPartnership || hasReview || hasPotential) booksWithEditorialDataCount += 1;
  }

  return {
    archivedRecordsCount,
    booksWithEditorialDataCount,
    partnershipsCount,
    reviewsCount,
    potentialCount,
    totalPreservedCount: archivedRecordsCount + booksWithEditorialDataCount,
  };
}
