import {
  Author,
  Book,
  Bookcase,
  LibraryFilterPreset,
  Series,
  ViewId,
} from '../types/library';
import { getAuthorNames, getShelfLocationLabel, normalizeText } from '../lib/analytics';

export type FavoriteKind = 'pagina' | 'estante' | 'autor' | 'serie' | 'consulta';

export interface FavoriteItem {
  id: string;
  targetKey: string;
  kind: FavoriteKind;
  /** Shortcut display name (can be renamed without altering the origin). */
  label: string;
  /** Original destination name kept intact for reference/unpin clarity. */
  originLabel: string;
  view: ViewId;
  filterPreset?: LibraryFilterPreset;
  universeId?: string;
  seriesId?: string;
  bookcaseId?: string;
  shelfId?: string;
  originNote?: string;
  createdAtLabel: string;
}

export type NotificationPeriod = 'hoje' | 'anteriores';
export type NotificationFilter = 'todas' | 'nao_lidas';

export type NotificationAction =
  | { kind: 'abrir_fila'; label: string }
  | { kind: 'ver_prateleira'; label: string; bookcaseCode: string; shelfNumber: number }
  | { kind: 'ver_serie'; label: string; seriesId?: string; universeId?: string }
  | { kind: 'ver_pendencias'; label: string }
  | { kind: 'abrir_biblioteca'; label: string; preset?: LibraryFilterPreset };

export interface NotificationItem {
  id: string;
  period: NotificationPeriod;
  title: string;
  context: string;
  timeLabel: string;
  read: boolean;
  action: NotificationAction;
}

export interface NavigationHistoryEntry {
  view: ViewId;
  label: string;
  libraryPreset?: LibraryFilterPreset;
  universeId?: string | null;
  seriesId?: string | null;
  shelfFocus?: { bookcaseId: string; shelfId: string } | null;
  intakeScreen?: 'none' | 'manual' | 'leitor' | 'massa' | 'fila';
}

export type SearchHitKind = 'livro' | 'estante' | 'autor' | 'serie' | 'universo' | 'tag';

export interface SearchBookHit {
  kind: 'livro';
  id: string;
  title: string;
  author: string;
  locationCode: string;
  isbn: string;
  coverTone: string;
  coverUrl: string | null;
  hasCover: boolean;
  source: 'real' | 'previa';
  bookRef?: Book;
}

export interface SearchShelfHit {
  kind: 'estante';
  id: string;
  code: string;
  name: string;
  theme: string;
  room: string;
  bookcaseId?: string;
  shelfId?: string;
  source: 'real' | 'previa';
}

export interface SearchAuthorHit {
  kind: 'autor';
  id: string;
  name: string;
  subtitle: string;
  authorId?: string;
}

export interface SearchSeriesHit {
  kind: 'serie' | 'universo';
  id: string;
  name: string;
  subtitle: string;
  seriesId?: string;
  universeId?: string;
  source: 'real' | 'previa';
}

export interface SearchTagHit {
  kind: 'tag';
  id: string;
  label: string;
  count: number;
}

export type GlobalSearchHit =
  | SearchBookHit
  | SearchShelfHit
  | SearchAuthorHit
  | SearchSeriesHit
  | SearchTagHit;

export interface GroupedSearchResults {
  books: SearchBookHit[];
  shelves: SearchShelfHit[];
  authors: SearchAuthorHit[];
  series: SearchSeriesHit[];
  tags: SearchTagHit[];
  totalMatches: number;
}

export interface RecentSearchEntry {
  id: string;
  query: string;
  label: string;
  kindLabel: string;
  hit?: GlobalSearchHit;
}

export interface GlobalShellState {
  favorites: FavoriteItem[];
  favoritesExpanded: boolean;
  savedQueriesAvailable: Array<{
    id: string;
    label: string;
    preset: LibraryFilterPreset;
    description: string;
  }>;
  notifications: NotificationItem[];
  notificationFilter: NotificationFilter;
  recentSearches: RecentSearchEntry[];
  navigationHistory: NavigationHistoryEntry[];
}

export const INITIAL_FAVORITES: FavoriteItem[] = [];

export const INITIAL_SAVED_QUERIES: Array<{
  id: string;
  label: string;
  preset: LibraryFilterPreset;
  description: string;
}> = [];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];

export const INITIAL_RECENT_SEARCHES: RecentSearchEntry[] = [];

export function createInitialGlobalShellState(): GlobalShellState {
  return {
    favorites: [],
    favoritesExpanded: true,
    savedQueriesAvailable: [],
    notifications: [],
    notificationFilter: 'todas',
    recentSearches: [],
    navigationHistory: [],
  };
}

export function normalizeIsbnDigits(value: string): string {
  return value.replace(/[^0-9xX]/g, '').toLowerCase();
}

export function looksLikeIsbnQuery(value: string): boolean {
  const digits = normalizeIsbnDigits(value);
  return digits.length >= 6 && /^[0-9\s\-xX]+$/.test(value.trim());
}

export function formatFavoriteTargetKey(candidate: {
  kind: FavoriteKind;
  view: ViewId;
  filterPreset?: LibraryFilterPreset;
  universeId?: string;
  seriesId?: string;
  bookcaseId?: string;
  shelfId?: string;
}): string {
  if (candidate.kind === 'consulta' && candidate.filterPreset) {
    const parts: string[] = [];
    if (candidate.filterPreset.query?.trim()) {
      parts.push(`query=${candidate.filterPreset.query.trim()}`);
    }
    if (candidate.filterPreset.status && candidate.filterPreset.status !== 'todos') {
      parts.push(`status=${candidate.filterPreset.status}`);
    }
    if (candidate.filterPreset.genre) {
      parts.push(`genre=${candidate.filterPreset.genre}`);
    }
    if (candidate.filterPreset.bookcaseId) {
      parts.push(`bookcase=${candidate.filterPreset.bookcaseId}`);
    }
    if (candidate.filterPreset.flag && candidate.filterPreset.flag !== 'none') {
      parts.push(`flag=${candidate.filterPreset.flag}`);
    }
    if (parts.length > 0) {
      return `consulta:${parts.sort().join('&')}`;
    }
  }
  if (candidate.kind === 'serie' && candidate.universeId) {
    return `serie:universe=${candidate.universeId}`;
  }
  if (candidate.kind === 'serie' && candidate.seriesId) {
    return `serie:id=${candidate.seriesId}`;
  }
  if (candidate.kind === 'estante' && candidate.bookcaseId) {
    return `estante:${candidate.bookcaseId}${candidate.shelfId ? `:${candidate.shelfId}` : ''}`;
  }
  return `pagina:${candidate.view}`;
}

export function isFavoritePinned(favorites: FavoriteItem[], targetKey: string): boolean {
  return favorites.some((f) => f.targetKey === targetKey);
}

export function toggleFavoritePin(
  favorites: FavoriteItem[],
  candidate: Omit<FavoriteItem, 'id' | 'createdAtLabel'>
): { next: FavoriteItem[]; pinned: boolean } {
  const existing = favorites.find((f) => f.targetKey === candidate.targetKey);
  if (existing) {
    return {
      next: favorites.filter((f) => f.targetKey !== candidate.targetKey),
      pinned: false,
    };
  }
  const created: FavoriteItem = {
    ...candidate,
    id: `fav-${Date.now()}-${favorites.length}`,
    createdAtLabel: 'Fixado nesta sessão',
  };
  return {
    next: [...favorites, created],
    pinned: true,
  };
}

export function renameFavoriteItem(
  favorites: FavoriteItem[],
  id: string,
  rawLabel: string
): FavoriteItem[] {
  const trimmed = rawLabel.trim();
  if (!trimmed) return favorites;
  return favorites.map((item) => (item.id === id ? { ...item, label: trimmed } : item));
}

export function reorderFavoritesList(
  favorites: FavoriteItem[],
  fromIndex: number,
  toIndex: number
): FavoriteItem[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= favorites.length ||
    toIndex >= favorites.length ||
    fromIndex === toIndex
  ) {
    return favorites;
  }
  const copy = [...favorites];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function countUnreadNotifications(notifications: NotificationItem[]): number {
  return notifications.reduce((acc, item) => acc + (item.read ? 0 : 1), 0);
}

export function markNotificationAsRead(
  notifications: NotificationItem[],
  id: string
): NotificationItem[] {
  return notifications.map((item) => (item.id === id ? { ...item, read: true } : item));
}

export function markAllNotificationsAsRead(
  notifications: NotificationItem[]
): NotificationItem[] {
  return notifications.map((item) => (item.read ? item : { ...item, read: true }));
}

export function addRecentSearchEntry(
  recents: RecentSearchEntry[],
  entry: Omit<RecentSearchEntry, 'id'>
): RecentSearchEntry[] {
  const norm = normalizeText(entry.query);
  if (!norm) return recents;
  const filtered = recents.filter((r) => normalizeText(r.query) !== norm);
  return [
    {
      ...entry,
      id: `rec-${Date.now()}-${filtered.length}`,
    },
    ...filtered,
  ].slice(0, 6);
}

export interface GlobalSearchSources {
  books: Book[];
  authors: Author[];
  seriesList: Series[];
  bookcases: Bookcase[];
  authorsById: Map<string, Author>;
}

export function searchGlobalIndex(
  rawQuery: string,
  sources: GlobalSearchSources
): GroupedSearchResults {
  const qNorm = normalizeText(rawQuery);
  const qIsbn = looksLikeIsbnQuery(rawQuery) ? normalizeIsbnDigits(rawQuery) : '';

  if (!qNorm && !qIsbn) {
    return {
      books: [],
      shelves: [],
      authors: [],
      series: [],
      tags: [],
      totalMatches: 0,
    };
  }

  const matchesTextOrIsbn = (textParts: string[], isbn?: string | null) => {
    const hay = normalizeText(textParts.join(' '));
    if (qNorm && hay.includes(qNorm)) return true;
    if (qIsbn && isbn && normalizeIsbnDigits(isbn).includes(qIsbn)) return true;
    // Also support stripping hyphens when user types full hyphenated ISBN as text
    if (qNorm.includes('-') && isbn) {
      const stripped = normalizeIsbnDigits(rawQuery);
      if (stripped.length >= 6 && normalizeIsbnDigits(isbn).includes(stripped)) {
        return true;
      }
    }
    return false;
  };

  const bookHits: SearchBookHit[] = [];
  const seenBookKeys = new Set<string>();

  for (const b of sources.books) {
    const bc = b.bookcaseId
      ? sources.bookcases.find((item) => item.id === b.bookcaseId) ?? null
      : null;
    const sh =
      bc && b.shelfId ? bc.shelves.find((item) => item.id === b.shelfId) ?? null : null;
    const officialLoc =
      bc && sh ? `${bc.code}-P${String(sh.number).padStart(2, '0')}` : null;
    const loc = officialLoc ?? getShelfLocationLabel(b, sources.bookcases);
    const authorNames = getAuthorNames(b, sources.authorsById);
    const seriesName = b.seriesId
      ? sources.seriesList.find((s) => s.id === b.seriesId)?.name ?? ''
      : '';
    const hit = matchesTextOrIsbn(
      [
        b.title,
        authorNames,
        b.publisher,
        b.genre,
        b.arcoCode ?? '',
        b.themes.join(' '),
        loc,
        getShelfLocationLabel(b, sources.bookcases),
        seriesName,
      ],
      b.isbn
    );
    if (hit) {
      const key = `real:${b.id}`;
      if (!seenBookKeys.has(key)) {
        seenBookKeys.add(key);
        bookHits.push({
          kind: 'livro',
          id: key,
          title: b.title,
          author: authorNames,
          locationCode: loc,
          isbn: b.isbn ?? '',
          coverTone: b.coverTone,
          coverUrl: b.coverUrl ?? null,
          hasCover: b.hasCover,
          source: 'real',
          bookRef: b,
        });
      }
    }
  }

  // Shelves: include bookcase matches and exact shelf codes like E02-P03
  const shelfHits: SearchShelfHit[] = [];
  const seenShelfCodes = new Set<string>();

  for (const bc of sources.bookcases) {
    if (matchesTextOrIsbn([bc.code, bc.name, bc.room])) {
      if (!seenShelfCodes.has(bc.code)) {
        seenShelfCodes.add(bc.code);
        shelfHits.push({
          kind: 'estante',
          id: `shelf-bc-${bc.id}`,
          code: bc.code,
          name: bc.name,
          theme: bc.name,
          room: bc.room,
          bookcaseId: bc.id,
          source: 'real',
        });
      }
    }
    for (const sh of bc.shelves) {
      const shelfCode = `${bc.code}-P${String(sh.number).padStart(2, '0')}`;
      if (matchesTextOrIsbn([shelfCode, bc.name, sh.label ?? '', bc.room])) {
        if (!seenShelfCodes.has(shelfCode)) {
          seenShelfCodes.add(shelfCode);
          shelfHits.push({
            kind: 'estante',
            id: `shelf-${bc.id}-${sh.id}`,
            code: shelfCode,
            name: bc.name,
            theme: sh.label ?? bc.name,
            room: bc.room,
            bookcaseId: bc.id,
            shelfId: sh.id,
            source: 'real',
          });
        }
      }
    }
  }

  const authorHits: SearchAuthorHit[] = sources.authors
    .filter((a) => matchesTextOrIsbn([a.name, a.nationality, ...(a.pseudonyms ?? [])]))
    .slice(0, 4)
    .map((a) => ({
      kind: 'autor' as const,
      id: `auth-${a.id}`,
      name: a.name,
      subtitle: a.nationality,
      authorId: a.id,
    }));

  const seriesHits: SearchSeriesHit[] = [];
  for (const s of sources.seriesList) {
    if (matchesTextOrIsbn([s.name, s.notes ?? ''])) {
      if (!seriesHits.some((h) => normalizeText(h.name) === normalizeText(s.name))) {
        seriesHits.push({
          kind: 'serie',
          id: `rser-${s.id}`,
          name: s.name,
          subtitle: `Série · ${s.totalPublishedVolumes} vol.`,
          seriesId: s.id,
          source: 'real',
        });
      }
    }
  }

  // Tags / themes from books
  const tagCounts = new Map<string, number>();
  for (const b of sources.books) {
    for (const tag of b.themes) {
      if (matchesTextOrIsbn([tag])) {
        tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
    if (b.genre && matchesTextOrIsbn([b.genre])) {
      tagCounts.set(b.genre, (tagCounts.get(b.genre) ?? 0) + 1);
    }
  }

  const tagHits: SearchTagHit[] = Array.from(tagCounts.entries())
    .slice(0, 4)
    .map(([label, count]) => ({
      kind: 'tag',
      id: `tag-${normalizeText(label)}`,
      label,
      count,
    }));

  const books = bookHits.slice(0, 6);
  const shelves = shelfHits.slice(0, 4);
  const series = seriesHits.slice(0, 4);

  return {
    books,
    shelves,
    authors: authorHits,
    series,
    tags: tagHits,
    totalMatches: bookHits.length + shelfHits.length + authorHits.length + seriesHits.length + tagCounts.size,
  };
}
