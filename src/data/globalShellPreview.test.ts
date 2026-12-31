import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NotificationItem,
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
import { createSeedState } from './seed';

function buildTestSources() {
  const seed = createSeedState();
  return {
    books: seed.books,
    authors: seed.authors,
    seriesList: seed.series,
    bookcases: seed.bookcases,
    authorsById: new Map(seed.authors.map((a) => [a.id, a])),
  };
}

test('global search matches shelf code E02-P03 with books and shelf hit', () => {
  const sources = buildTestSources();
  const res = searchGlobalIndex('E02-P03', sources);

  assert.ok(res.books.length >= 1, 'Expected at least one book on E02-P03');
  assert.ok(res.books.every((b) => b.locationCode === 'E02-P03'));
  assert.ok(res.shelves.some((s) => s.code === 'E02-P03'), 'Expected E02-P03 shelf match');
});

test('global search matches hyphenated ISBN regardless of formatting', () => {
  const sources = buildTestSources();
  const withHyphens = searchGlobalIndex('978-85-7326-646-7', sources);
  const withoutHyphens = searchGlobalIndex('9788573266467', sources);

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

test('favorites start empty and support pin, reorder, rename without changing origin, and unpin', () => {
  const state = createInitialGlobalShellState();
  assert.equal(state.favorites.length, 0);

  // Pin two real queries
  const firstKey = formatFavoriteTargetKey({
    kind: 'pagina',
    view: 'estantes',
  });
  const withFirst = toggleFavoritePin(state.favorites, {
    targetKey: firstKey,
    kind: 'pagina',
    label: 'Estantes',
    originLabel: 'Estantes',
    view: 'estantes',
  });
  assert.equal(withFirst.pinned, true);
  assert.equal(withFirst.next.length, 1);

  const targetKey = formatFavoriteTargetKey({
    kind: 'consulta',
    view: 'biblioteca',
    filterPreset: { status: 'lendo' },
  });
  const pinnedResult = toggleFavoritePin(withFirst.next, {
    targetKey,
    kind: 'consulta',
    label: 'Em leitura',
    originLabel: 'Biblioteca · Lendo',
    view: 'biblioteca',
    filterPreset: { status: 'lendo' },
  });
  assert.equal(pinnedResult.pinned, true);
  assert.equal(pinnedResult.next.length, 2);

  // Rename shortcut preserves originLabel & targetKey
  const renamed = renameFavoriteItem(pinnedResult.next, pinnedResult.next[1].id, 'Leituras atuais');
  assert.equal(renamed[1].label, 'Leituras atuais');
  assert.equal(renamed[1].originLabel, 'Biblioteca · Lendo');
  assert.equal(renamed[1].targetKey, targetKey);

  // Reorder moves item cleanly
  const reordered = reorderFavoritesList(renamed, 1, 0);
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
  assert.equal(unpinned.next.length, 1);
});

test('notifications start empty and track unread state individually and mark all as read', () => {
  const state = createInitialGlobalShellState();
  assert.equal(state.notifications.length, 0);

  const realNotifications: NotificationItem[] = [
    {
      id: 'notif-real-1',
      period: 'hoje',
      title: 'Livro cadastrado',
      context: 'Duna salvo em E01-P01.',
      timeLabel: 'Agora',
      read: false,
      action: { kind: 'abrir_biblioteca', label: 'Ver biblioteca' },
    },
    {
      id: 'notif-real-2',
      period: 'hoje',
      title: 'ISBN pendente',
      context: 'Item aguardando revisão.',
      timeLabel: 'Agora',
      read: false,
      action: { kind: 'ver_pendencias', label: 'Ver pendências' },
    },
  ];

  assert.equal(countUnreadNotifications(realNotifications), 2);

  const afterSingle = markNotificationAsRead(realNotifications, 'notif-real-1');
  assert.equal(countUnreadNotifications(afterSingle), 1);
  assert.equal(afterSingle.find((n) => n.id === 'notif-real-1')?.read, true);

  const afterAll = markAllNotificationsAsRead(afterSingle);
  assert.equal(countUnreadNotifications(afterAll), 0);
});
