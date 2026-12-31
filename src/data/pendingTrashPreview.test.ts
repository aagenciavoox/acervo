import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPendingFieldResolution,
  computePendingSummary,
  createInitialPendingTrashPreviewState,
  getDuplicateDifferences,
  getTrashPositionConflict,
  resolveDuplicateItem,
  restoreTrashItem,
  simulatePermanentDeleteTrashItem,
  updatePendingItemStatus,
} from './pendingTrashPreview';

test('acceptance 12.01: assigning location to Caderno de cinzas keeps missing cover open and explains new total', () => {
  const initial = createInitialPendingTrashPreviewState();
  const before = computePendingSummary(initial.items, initial.filters);

  const cadernoOpenBefore = initial.items.filter(
    (i) => i.entityId === 'ent-caderno-cinzas' && i.status === 'aberta'
  );
  assert.equal(cadernoOpenBefore.length, 2);

  const next = applyPendingFieldResolution(initial, 'pend-01', 'E03-P02', false);
  const after = computePendingSummary(next.items, next.filters);

  const cadernoOpenAfter = next.items.filter(
    (i) => i.entityId === 'ent-caderno-cinzas' && i.status === 'aberta'
  );
  assert.equal(cadernoOpenAfter.length, 1);
  assert.equal(cadernoOpenAfter[0].reason, 'capa_ausente');
  assert.equal(cadernoOpenAfter[0].optional, true);
  assert.equal(after.totalOpenReasons, before.totalOpenReasons - 1);
  assert.equal(after.uniqueOpenItems, before.uniqueOpenItems);
  assert.match(next.notice?.detail ?? '', /capa ausente, opcional/i);
  assert.match(
    next.notice?.detail ?? '',
    new RegExp(`de ${before.totalOpenReasons} para ${after.totalOpenReasons}`)
  );
});

test('sensitive data rule: no author self-declaration absence appears in pending queue', () => {
  const state = createInitialPendingTrashPreviewState();
  const forbidden = state.items.filter((i) =>
    /autodeclara|identidade racial|gênero do autor|neurodiver/i.test(
      `${i.reasonLabel} ${i.context}`
    )
  );
  assert.equal(forbidden.length, 0);
});

test('acceptance 12.02: same-ISBN copies in different locations marked as distinct remain both visible', () => {
  const initial = createInitialPendingTrashPreviewState();
  const dup = initial.items.find((i) => i.id === 'pend-06');
  assert.ok(dup?.duplicatePair);

  const diffs = getDuplicateDifferences(dup.duplicatePair);
  assert.equal(diffs.isbn, false);
  assert.equal(diffs.location, true);
  assert.equal(diffs.history, true);

  const after = resolveDuplicateItem(initial, 'pend-06', 'exemplares_diferentes');
  const pairCopies = after.activeCopies.filter((c) => c.isbn === '978-65-8001-012-4');
  assert.equal(pairCopies.length, 2);
  assert.deepEqual(
    pairCopies.map((c) => c.location).sort(),
    ['E01-P02', 'E04-P01']
  );
  assert.equal(after.distinctPairsKept.length, 1);
});

test('duplicate pair with equal title but different ISBN highlights divergences', () => {
  const state = createInitialPendingTrashPreviewState();
  const dup = state.items.find((i) => i.id === 'pend-07');
  assert.ok(dup?.duplicatePair);
  const diffs = getDuplicateDifferences(dup.duplicatePair);
  assert.equal(diffs.title, false);
  assert.equal(diffs.isbn, true);
  assert.equal(diffs.publisher, true);
  assert.equal(diffs.language, true);
});

test('merge preview preserves combined readings and notes without dropping history', () => {
  const state = createInitialPendingTrashPreviewState();
  const after = resolveDuplicateItem(state, 'pend-06', 'mesclar', {
    location: 'b',
    title: 'a',
  });
  const merged = after.activeCopies.find((c) => c.copyId === 'dup-a');
  assert.ok(merged);
  assert.equal(merged.location, 'E04-P01');
  assert.match(merged.note, /2 leitura\(s\) e 3 nota\(s\)/);
});

test('acceptance 12.03: restoring EX-024 detects E02-P02 conflict with EX-025 and canceling keeps sibling untouched', () => {
  const initial = createInitialPendingTrashPreviewState();
  const conflict = getTrashPositionConflict(initial, 'trash-01');
  assert.ok(conflict);
  assert.equal(conflict.copyCode, 'EX-025');
  assert.equal(conflict.location, 'E02-P02');

  // Trying to restore to original slot fails safely with conflict
  const blocked = restoreTrashItem(initial, 'trash-01', 'original');
  assert.ok(blocked.conflict);
  assert.equal(blocked.state.trashItems.some((t) => t.id === 'trash-01'), true);
  const ex025 = blocked.state.activeCopies.find((c) => c.copyCode === 'EX-025');
  assert.equal(ex025?.location, 'E02-P02');

  // Repositioning restores EX-024 elsewhere without moving EX-025
  const repositioned = restoreTrashItem(initial, 'trash-01', 'reposicionar', 'E06-P02');
  assert.equal(repositioned.conflict, null);
  assert.equal(repositioned.state.trashItems.some((t) => t.id === 'trash-01'), false);
  assert.equal(
    repositioned.state.activeCopies.find((c) => c.copyCode === 'EX-025')?.location,
    'E02-P02'
  );
  assert.equal(
    repositioned.state.activeCopies.find((c) => c.copyCode === 'EX-024')?.location,
    'E06-P02'
  );
});

test('trash restore without location keeps sibling copy intact', () => {
  const initial = createInitialPendingTrashPreviewState();
  const result = restoreTrashItem(initial, 'trash-01', 'sem_local');
  assert.equal(
    result.state.activeCopies.find((c) => c.copyCode === 'EX-024')?.location,
    null
  );
  assert.equal(
    result.state.activeCopies.find((c) => c.copyCode === 'EX-025')?.location,
    'E02-P02'
  );
});

test('simulated permanent delete removes item only from preview trash and logs simulation', () => {
  const initial = createInitialPendingTrashPreviewState();
  const after = simulatePermanentDeleteTrashItem(initial, 'trash-02');
  assert.equal(after.trashItems.some((t) => t.id === 'trash-02'), false);
  assert.equal(after.simulatedDeleteLog.length, 1);
  assert.equal(after.simulatedDeleteLog[0].name, 'Vento de outubro');
  assert.match(after.trashNotice?.detail ?? '', /Nenhum registro real/i);
});

test('queue status updates preserve filter behavior', () => {
  const initial = createInitialPendingTrashPreviewState();
  const snoozed = updatePendingItemStatus(initial, 'pend-03', 'adiada', false);
  const openSummary = computePendingSummary(snoozed.items, {
    ...snoozed.filters,
    status: 'ativas',
  });
  const snoozedSummary = computePendingSummary(snoozed.items, {
    ...snoozed.filters,
    status: 'adiada',
  });
  assert.equal(openSummary.filteredItems.some((i) => i.id === 'pend-03'), false);
  assert.equal(snoozedSummary.filteredItems.some((i) => i.id === 'pend-03'), true);
});
