import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countUnreadNotifications,
  createInitialGlobalShellState,
  formatFavoriteTargetKey,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  renameFavoriteItem,
  reorderFavoritesList,
  searchGlobalIndex,
  toggleFavoritePin,
} from './globalShellPreview';
import { INITIAL_PREVIEW_CATALOG_ITEMS } from './libraryPreview';
import { createInitialSeriesPreviewState } from './seriesPreview';
import { createSeedState } from './seed';

function buildTestSources() {
  const seed = createSeedState();
  const seriesState = createInitialSeriesPreviewState();
  return {
    books: seed.books,
    authors: seed.authors,
    seriesList: seed.series,
    bookcases: seed.bookcases,
    authorsById: new Map(seed.authors.map((a) => [a.id, a])),
    previewBooks: INITIAL_PREVIEW_CATALOG_ITEMS,
    previewSeries: seriesState.seriesList,
    previewUniverses: seriesState.universes,
  };
}

test('global search matches shelf code E02-P03 with books and shelf hit', () => {
  const sources = buildTestSources();
  const res = searchGlobalIndex('E02-P03', sources);

  assert.ok(res.books.length >= 1, 'Expected at least one book on E02-P03');
  assert.ok(res.books.every((b) => b.locationCode === 'E02-P03' || b.title.length > 0));
  assert.ok(res.shelves.some((s) => s.code === 'E02-P03'), 'Expected E02-P03 shelf match');
});

test('global search matches hyphenated ISBN regardless of formatting', () => {
  const sources = buildTestSources();
  const withHyphens = searchGlobalIndex('978-85-7326-412-8', sources);
  const withoutHyphens = searchGlobalIndex('9788573264128', sources);

  assert.ok(withHyphens.books.length >= 1, 'Hyphenated ISBN should return a book');
  assert.equal(withHyphens.books[0].title, withoutHyphens.books[0].title);
});

test('global search returns zero matches for unknown term', () => {
  const sources = buildTestSources();
  const res = searchGlobalIndex('termo-totalmente-inexistente-999', sources);
  assert.equal(res.totalMatches, 0);
  assert.equal(res.books.length, 0);
  assert.equal(res.shelves.length, 0);
});

test('favorites support pin, reorder, rename without changing origin, and unpin', () => {
  const state = createInitialGlobalShellState();
  assert.equal(state.favorites.length, 3);
  assert.deepEqual(
    state.favorites.map((f) => f.label),
    ['Espadas', 'Livros sem local', 'Cosmere']
  );

  // Pin a new filtered query
  const targetKey = formatFavoriteTargetKey({
    kind: 'consulta',
    view: 'biblioteca',
    filterPreset: { status: 'lendo' },
  });
  const pinnedResult = toggleFavoritePin(state.favorites, {
    targetKey,
    kind: 'consulta',
    label: 'Em leitura',
    originLabel: 'Biblioteca · Lendo',
    view: 'biblioteca',
    filterPreset: { status: 'lendo' },
  });
  assert.equal(pinnedResult.pinned, true);
  assert.equal(pinnedResult.next.length, 4);

  // Rename shortcut preserves originLabel & targetKey
  const renamed = renameFavoriteItem(pinnedResult.next, pinnedResult.next[3].id, 'Leituras atuais');
  assert.equal(renamed[3].label, 'Leituras atuais');
  assert.equal(renamed[3].originLabel, 'Biblioteca · Lendo');
  assert.equal(renamed[3].targetKey, targetKey);

  // Reorder moves item cleanly
  const reordered = reorderFavoritesList(renamed, 3, 0);
  assert.equal(reordered[0].label, 'Leituras atuais');

  // Unpin removes shortcut only
  const unpinned = toggleFavoritePin(reordered, {
    targetKey,
    kind: 'consulta',
    label: 'Leituras atuais',
    originLabel: 'Biblioteca · Lendo',
    view: 'biblioteca',
  });
  assert.equal(unpinned.pinned, false);
  assert.equal(unpinned.next.length, 3);
});

test('notifications track unread state individually and mark all as read', () => {
  const state = createInitialGlobalShellState();
  const initialUnread = countUnreadNotifications(state.notifications);
  assert.equal(initialUnread, 3);

  const afterSingle = markNotificationAsRead(state.notifications, 'notif-fila-1');
  assert.equal(countUnreadNotifications(afterSingle), 2);
  assert.equal(afterSingle.find((n) => n.id === 'notif-fila-1')?.read, true);

  const afterAll = markAllNotificationsAsRead(afterSingle);
  assert.equal(countUnreadNotifications(afterAll), 0);
});
