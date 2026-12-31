import { Author, Book } from '../types/library';
import { SAMPLE_ISBN_CATALOG } from '../data/repository';
import { buildWorkKey, getAuthorNames, normalizeIsbn } from './analytics';

export type LookupSource = 'local' | 'google_books' | 'open_library';

export interface BookLookupResult {
  title: string;
  subtitle?: string;
  authorName: string;
  isbn: string;
  publisher: string;
  publicationYear: number | null;
  pages: number;
  genre: string;
  subgenre?: string;
  originalLanguage: string;
  coverUrl?: string | null;
  source: LookupSource;
}

const LANGUAGE_MAP: Record<string, string> = {
  pt: 'Português',
  'pt-br': 'Português',
  por: 'Português',
  en: 'Inglês',
  eng: 'Inglês',
  es: 'Espanhol',
  spa: 'Espanhol',
  fr: 'Francês',
  fre: 'Francês',
  fra: 'Francês',
  de: 'Alemão',
  deu: 'Alemão',
  ger: 'Alemão',
  it: 'Italiano',
  ita: 'Italiano',
  ja: 'Japonês',
  jpn: 'Japonês',
  ko: 'Coreano',
  kor: 'Coreano',
  ru: 'Russo',
  rus: 'Russo',
  zh: 'Mandarim',
  chi: 'Mandarim',
  zho: 'Mandarim',
};

export function mapLanguageToPortuguese(code?: string | null): string {
  if (!code) return 'Português';
  const normalized = code.trim().toLowerCase();
  return LANGUAGE_MAP[normalized] ?? 'Português';
}

export function mapCategoriesToGenre(categories?: string[] | null): string {
  if (!categories || categories.length === 0) return '';
  const joined = categories.join(' ').toLowerCase();
  if (/science fiction|sci-fi|ficção científica|ficcao cientifica/.test(joined)) {
    return 'Ficção Científica';
  }
  if (/fantasy|fantasia/.test(joined)) return 'Fantasia';
  if (/mystery|detective|thriller|crime|mistério|suspense/.test(joined)) return 'Mistério';
  if (/horror|terror|gothic/.test(joined)) return 'Horror';
  if (/poetry|poesia|poems/.test(joined)) return 'Poesia';
  if (/comics|graphic novel|quadrinhos|mangá|manga/.test(joined)) return 'Quadrinhos';
  if (/biograph|memoir|autobiograph|biografia|memórias/.test(joined)) return 'Biografia';
  if (/short stor|contos/.test(joined)) return 'Contos';
  if (
    /history|história|essay|ensaios|philosophy|filosofia|sociology|psychology|science|non-?fiction|não ficção|nao ficcao|self-help|business/.test(
      joined
    )
  ) {
    return 'Não Ficção';
  }
  if (/fiction|romance|novel|literary|ficção/.test(joined)) return 'Romance';
  return '';
}

export function normalizeCoverUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let url = raw.trim();
  if (!url) return null;
  if (url.startsWith('http://')) {
    url = `https://${url.slice(7)}`;
  }
  if (url.includes('books.google.com') || url.includes('books.googleusercontent.com')) {
    url = url.replace('&edge=curl', '').replace('edge=curl&', '').replace('?edge=curl', '');
  }
  return url;
}

export function parseYearFromDateString(raw?: string | number | null): number | null {
  if (raw == null) return null;
  const match = String(raw).match(/\b(1[4-9]\d{2}|20[0-3]\d)\b/);
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

interface GoogleBooksVolumeItem {
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    language?: string;
    industryIdentifiers?: Array<{ type?: string; identifier?: string }>;
    imageLinks?: {
      extraLarge?: string;
      large?: string;
      medium?: string;
      small?: string;
      thumbnail?: string;
      smallThumbnail?: string;
    };
  };
}

export function parseGoogleBooksVolume(
  item: GoogleBooksVolumeItem | null | undefined,
  fallbackIsbn = ''
): BookLookupResult | null {
  const info = item?.volumeInfo;
  if (!info || !info.title?.trim()) return null;

  const ids = info.industryIdentifiers ?? [];
  const isbn13 = ids.find((i) => i.type === 'ISBN_13')?.identifier;
  const isbn10 = ids.find((i) => i.type === 'ISBN_10')?.identifier;
  const cleanIsbn = normalizeIsbn(fallbackIsbn || isbn13 || isbn10 || '');

  const imageLinks = info.imageLinks;
  const rawCover =
    imageLinks?.large ||
    imageLinks?.medium ||
    imageLinks?.thumbnail ||
    imageLinks?.small ||
    imageLinks?.smallThumbnail ||
    null;

  return {
    title: info.title.trim(),
    subtitle: info.subtitle?.trim() || undefined,
    authorName: info.authors?.filter(Boolean).join(', ') || '',
    isbn: cleanIsbn,
    publisher: info.publisher?.trim() || '',
    publicationYear: parseYearFromDateString(info.publishedDate),
    pages: typeof info.pageCount === 'number' && info.pageCount > 0 ? info.pageCount : 0,
    genre: mapCategoriesToGenre(info.categories),
    originalLanguage: mapLanguageToPortuguese(info.language),
    coverUrl: normalizeCoverUrl(rawCover),
    source: 'google_books',
  };
}

interface OpenLibraryEntry {
  title?: string;
  subtitle?: string;
  authors?: Array<{ name?: string }>;
  publishers?: Array<{ name?: string }>;
  publish_date?: string;
  number_of_pages?: number;
  subjects?: Array<{ name?: string } | string>;
  cover?: { large?: string; medium?: string; small?: string };
}

export function parseOpenLibraryEntry(
  entry: OpenLibraryEntry | null | undefined,
  cleanIsbn: string
): BookLookupResult | null {
  if (!entry || !entry.title?.trim()) return null;
  const subjectNames = (entry.subjects ?? [])
    .map((s) => (typeof s === 'string' ? s : s?.name ?? ''))
    .filter(Boolean);

  const coverUrl =
    normalizeCoverUrl(entry.cover?.large) ||
    normalizeCoverUrl(entry.cover?.medium) ||
    normalizeCoverUrl(entry.cover?.small) ||
    (cleanIsbn.length >= 10
      ? `https://covers.openlibrary.org/b/isbn/${cleanIsbn}-L.jpg?default=false`
      : null);

  return {
    title: entry.title.trim(),
    subtitle: entry.subtitle?.trim() || undefined,
    authorName:
      (entry.authors ?? [])
        .map((a) => a.name?.trim())
        .filter(Boolean)
        .join(', ') || '',
    isbn: cleanIsbn,
    publisher: entry.publishers?.[0]?.name?.trim() || '',
    publicationYear: parseYearFromDateString(entry.publish_date),
    pages:
      typeof entry.number_of_pages === 'number' && entry.number_of_pages > 0
        ? entry.number_of_pages
        : 0,
    genre: mapCategoriesToGenre(subjectNames),
    originalLanguage: 'Português',
    coverUrl,
    source: 'open_library',
  };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 6000): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function lookupBookByIsbn(rawIsbn: string): Promise<BookLookupResult | null> {
  const clean = normalizeIsbn(rawIsbn);
  if (clean.length < 10) return null;

  // 1. Instant local sample catalog match with direct Open Library cover URL
  const localHit = SAMPLE_ISBN_CATALOG[clean];
  if (localHit) {
    return {
      ...localHit,
      isbn: clean,
      coverUrl: `https://covers.openlibrary.org/b/isbn/${clean}-L.jpg?default=false`,
      source: 'local',
    };
  }

  // 2. Open Library API first (CORS-friendly, no rate-limit 429 errors)
  const olData = (await fetchJsonWithTimeout(
    `https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(clean)}&format=json&jscmd=data`
  )) as Record<string, OpenLibraryEntry> | null;
  const olParsed = parseOpenLibraryEntry(olData?.[`ISBN:${clean}`], clean);

  if (olParsed && olParsed.pages > 0 && olParsed.publisher) {
    return olParsed;
  }

  // 3. Google Books API fallback / enrichment (strong Portuguese metadata)
  const googleData = (await fetchJsonWithTimeout(
    `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(clean)}&maxResults=3`
  )) as { items?: GoogleBooksVolumeItem[] } | null;

  const googleParsed =
    googleData?.items
      ?.map((item) => parseGoogleBooksVolume(item, clean))
      .find((res): res is BookLookupResult => res !== null) ?? null;

  if (googleParsed && olParsed) {
    return {
      ...googleParsed,
      publisher: googleParsed.publisher || olParsed.publisher,
      publicationYear: googleParsed.publicationYear ?? olParsed.publicationYear,
      pages: googleParsed.pages || olParsed.pages,
      genre: googleParsed.genre || olParsed.genre,
      coverUrl: googleParsed.coverUrl || olParsed.coverUrl,
    };
  }

  return olParsed ?? googleParsed;
}

export async function searchBooksByQuery(query: string): Promise<BookLookupResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const data = (await fetchJsonWithTimeout(
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(trimmed)}&maxResults=6&langRestrict=pt`
  )) as { items?: GoogleBooksVolumeItem[] } | null;

  let items = data?.items ?? [];
  if (items.length === 0) {
    const broadData = (await fetchJsonWithTimeout(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(trimmed)}&maxResults=6`
    )) as { items?: GoogleBooksVolumeItem[] } | null;
    items = broadData?.items ?? [];
  }

  return items
    .map((item) => parseGoogleBooksVolume(item))
    .filter((res): res is BookLookupResult => res !== null);
}

export function findExistingDuplicates(
  books: Book[],
  candidate: { isbn?: string; title?: string; authorName?: string },
  authorsById: Map<string, Author>,
  excludeBookId?: string
): Book[] {
  const cleanIsbn = normalizeIsbn(candidate.isbn ?? '');
  const candidateTitle = candidate.title?.trim() ?? '';
  const candidateAuthor = candidate.authorName?.trim() ?? '';
  const candidateWorkKey =
    candidateTitle.length >= 2 ? buildWorkKey(candidateTitle, candidateAuthor) : '';

  return books.filter((book) => {
    if (excludeBookId && book.id === excludeBookId) return false;
    const bookIsbn = normalizeIsbn(book.isbn ?? '');
    if (cleanIsbn.length >= 10 && bookIsbn && bookIsbn === cleanIsbn) {
      return true;
    }
    if (candidateWorkKey) {
      const bookAuthor = getAuthorNames(book, authorsById);
      if (book.workKey === candidateWorkKey) return true;
      if (candidateTitle && !candidateAuthor) {
        if (buildWorkKey(book.title, '') === buildWorkKey(candidateTitle, '')) {
          return true;
        }
      } else if (
        buildWorkKey(book.title, bookAuthor) === candidateWorkKey
      ) {
        return true;
      }
    }
    return false;
  });
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 420,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível processar esta imagem.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Seu navegador não conseguiu compactar a imagem.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
