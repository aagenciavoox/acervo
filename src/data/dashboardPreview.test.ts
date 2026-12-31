import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SECTION_ORDER,
  PREVIEW_PENDING_REASONS,
  PREVIEW_SECTIONS,
  PREVIEW_WALLS,
  activatePreviewQueue,
  applyPreviewProgressUpdate,
  areLayoutConfigsEqual,
  clearPreviewQueue,
  computeDesktopSpanClasses,
  createDefaultLayoutConfig,
  createInitialDashboardPreviewState,
  isDefaultSectionOrder,
  moveSectionInOrder,
  pickRandomPreviewBook,
  reorderSectionByDrag,
  setPreviewScenario,
} from './dashboardPreview';

test('initial preview state starts with simulated queue in E02-P03, 6 core visible blocks and 4 optional hidden blocks', () => {
  const state = createInitialDashboardPreviewState();
  assert.equal(state.scenario, 'com_fila');
  assert.equal(state.activeQueue?.shelfCode, 'E02-P03');
  assert.equal(state.provisional, null);
  assert.equal(state.currentReadings.length, 3);
  assert.equal(PREVIEW_PENDING_REASONS.length, 3);
  assert.equal(PREVIEW_WALLS.length, 2);
  const totalBookcases = PREVIEW_WALLS.reduce((sum, w) => sum + w.bookcases.length, 0);
  assert.equal(totalBookcases, 10);

  assert.equal(PREVIEW_SECTIONS.length, 10);
  assert.equal(state.layout.visible.continuar, true);
  assert.equal(state.layout.visible.perfil_autoria, false);
  assert.equal(state.layout.visible.generos, false);
  assert.equal(state.layout.visible.tematicas, false);
  assert.equal(state.layout.visible.progresso_classificacao, false);
  assert.equal(isDefaultSectionOrder(state.layout.order), true);
});

test('moveSectionInOrder and reorderSectionByDrag reorder immutably and respect bounds', () => {
  const movedUp = moveSectionInOrder(DEFAULT_SECTION_ORDER, 'lendo', 'up');
  assert.equal(movedUp[1], 'lendo');
  assert.equal(movedUp[2], 'pendencias');
  assert.equal(isDefaultSectionOrder(movedUp), false);

  const clampedTop = moveSectionInOrder(DEFAULT_SECTION_ORDER, 'continuar', 'up');
  assert.deepEqual(clampedTop, DEFAULT_SECTION_ORDER);

  const dragged = reorderSectionByDrag(DEFAULT_SECTION_ORDER, 'estantes', 'continuar');
  assert.equal(dragged[0], 'estantes');
  assert.equal(dragged[1], 'continuar');
});

test('computeDesktopSpanClasses keeps 2:1 for Continuar+Pendencias and full-width for trailing odd block', () => {
  const defaultSpans = computeDesktopSpanClasses([
    'continuar',
    'pendencias',
    'lendo',
    'estantes',
    'recentes',
    'conexao',
  ]);
  assert.equal(defaultSpans.continuar, 'lg:col-span-8');
  assert.equal(defaultSpans.pendencias, 'lg:col-span-4');
  assert.equal(defaultSpans.lendo, 'lg:col-span-6');
  assert.equal(defaultSpans.estantes, 'lg:col-span-6');
  assert.equal(defaultSpans.recentes, 'lg:col-span-7');
  assert.equal(defaultSpans.conexao, 'lg:col-span-5');

  const oddSpans = computeDesktopSpanClasses(['continuar', 'pendencias', 'lendo']);
  assert.equal(oddSpans.continuar, 'lg:col-span-8');
  assert.equal(oddSpans.pendencias, 'lg:col-span-4');
  assert.equal(oddSpans.lendo, 'lg:col-span-12');

  const defaultA = createDefaultLayoutConfig();
  const defaultB = createDefaultLayoutConfig();
  assert.equal(areLayoutConfigsEqual(defaultA, defaultB), true);
  defaultB.visible.generos = true;
  assert.equal(areLayoutConfigsEqual(defaultA, defaultB), false);
});

test('switching to sem_fila clears activeQueue without opening provisional views', () => {
  const initial = createInitialDashboardPreviewState();
  const withoutQueue = setPreviewScenario(initial, 'sem_fila');
  assert.equal(withoutQueue.scenario, 'sem_fila');
  assert.equal(withoutQueue.activeQueue, null);
  assert.equal(withoutQueue.provisional, null);

  const resumed = activatePreviewQueue(withoutQueue, 'E04-P02');
  assert.equal(resumed.scenario, 'com_fila');
  assert.equal(resumed.activeQueue?.shelfCode, 'E04-P02');

  const clearedAgain = clearPreviewQueue(resumed);
  assert.equal(clearedAgain.scenario, 'sem_fila');
  assert.equal(clearedAgain.activeQueue, null);
});

test('applyPreviewProgressUpdate clamps currentPage in memory without mutating originals', () => {
  const initial = createInitialDashboardPreviewState();
  const updated = applyPreviewProgressUpdate(initial.currentReadings, 'prev-read-1', 999);
  assert.equal(updated[0].currentPage, updated[0].pages);
  assert.equal(initial.currentReadings[0].currentPage, 164);

  const clampedLow = applyPreviewProgressUpdate(updated, 'prev-read-1', -20);
  assert.equal(clampedLow[0].currentPage, 0);
});

test('pickRandomPreviewBook selects from fictional unread pool and avoids repeating previous draw', () => {
  const initial = createInitialDashboardPreviewState();
  const first = pickRandomPreviewBook(initial.currentReadings, null, () => 0);
  assert.ok(first);
  const second = pickRandomPreviewBook(initial.currentReadings, first.id, () => 0);
  assert.ok(second);
  assert.notEqual(second.id, first.id);
});
