import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COVER_WIDTH_MAX,
  COVER_WIDTH_MIN,
  applyDashboardPresetToPreview,
  clampCoverWidth,
  createEmptyPreviewFilters,
  createInitialLibraryPreviewState,
  filterAndSortPreviewItems,
  getActiveFilterChips,
  getQuickRecordNeighbors,
  getReadingProgressSummary,
  getSiblingEditions,
  groupFilteredPreviewWorks,
  removeFilterChip,
  simulateStatusUpdate,
  simulateTrashPreviewItem,
  toggleExpandedWorkId,
  togglePreviewSelection,
  undoSimulatedTrash,
} from './libraryPreview';

test('initial library preview state includes no-cover works and works with two distinct editions', () => {
  const state = createInitialLibraryPreviewState();
  assert.equal(state.viewMode, 'capas');
  assert.equal(state.scenario, 'populado');
  assert.equal(state.items.length, 18);

  const withoutCover = state.items.filter((item) => !item.hasCover);
  assert.ok(withoutCover.length >= 2);
  assert.equal(withoutCover[0].title, 'Cadernos de Inverno');

  const maresEditions = getSiblingEditions(state.items, 'prev-work-mares');
  assert.equal(maresEditions.length, 2);
  assert.notEqual(maresEditions[0].copyCode, maresEditions[1].copyCode);
  assert.notEqual(maresEditions[0].publisher, maresEditions[1].publisher);
  assert.notEqual(maresEditions[0].locationCode, maresEditions[1].locationCode);

  const planaltoEditions = getSiblingEditions(state.items, 'prev-work-planalto');
  assert.equal(planaltoEditions.length, 2);
  assert.notEqual(planaltoEditions[0].copyCode, planaltoEditions[1].copyCode);
});

test('filterAndSortPreviewItems supports accent-insensitive search, flags, and sorting', () => {
  const state = createInitialLibraryPreviewState();

  const searchMares = filterAndSortPreviewItems(
    state.items,
    { ...createEmptyPreviewFilters(), query: 'mares' },
    'recentes'
  );
  assert.equal(searchMares.length, 2);

  const noCover = filterAndSortPreviewItems(
    state.items,
    { ...createEmptyPreviewFilters(), flag: 'sem_capa' },
    'titulo'
  );
  assert.equal(noCover.length, 3);
  assert.equal(noCover[0].title, 'Apontamentos de Oficina');

  const multiEdition = filterAndSortPreviewItems(
    state.items,
    { ...createEmptyPreviewFilters(), flag: 'duas_edicoes' },
    'localizacao'
  );
  assert.equal(multiEdition.length, 4);
  assert.equal(multiEdition[0].locationCode, 'E01-P02');

  const noResults = filterAndSortPreviewItems(
    state.items,
    { ...createEmptyPreviewFilters(), query: 'termo-inexistente-xyz' },
    'recentes'
  );
  assert.equal(noResults.length, 0);
});

test('active filter chips derive cleanly and support removing individual filters', () => {
  const filters = {
    query: 'E02-P03',
    status: 'lido' as const,
    genre: 'Contos',
    bookcaseCode: 'E02',
    flag: 'sem_capa' as const,
  };

  const chips = getActiveFilterChips(filters);
  assert.equal(chips.length, 5);

  const afterRemoveFlag = removeFilterChip(filters, 'flag');
  assert.equal(afterRemoveFlag.flag, 'todos');
  assert.equal(getActiveFilterChips(afterRemoveFlag).length, 4);

  const afterRemoveQuery = removeFilterChip(afterRemoveFlag, 'query');
  assert.equal(afterRemoveQuery.query, '');
  assert.equal(getActiveFilterChips(afterRemoveQuery).length, 3);
});

test('applyDashboardPresetToPreview maps dashboard presets cleanly into isolated preview filters', () => {
  const state = createInitialLibraryPreviewState();

  const lidoState = applyDashboardPresetToPreview(state, { status: 'lido' });
  assert.equal(lidoState.filters.status, 'lido');
  assert.equal(lidoState.viewMode, 'capas');

  const missingLoc = applyDashboardPresetToPreview(state, { flag: 'sem_localizacao' });
  assert.equal(missingLoc.filters.flag, 'sem_localizacao');
  const results = filterAndSortPreviewItems(missingLoc.items, missingLoc.filters, 'recentes');
  assert.equal(results.length, 2);

  const dupState = applyDashboardPresetToPreview(state, { flag: 'duplicados' });
  assert.equal(dupState.filters.flag, 'duas_edicoes');
});

test('simulated trash removes only the targeted exemplar in memory and undo restores exact position', () => {
  const state = createInitialLibraryPreviewState();
  const target = state.items.find((i) => i.copyCode === 'EX-007')!;
  const withSelection = {
    ...state,
    selectedIds: togglePreviewSelection([], target.id),
    quickRecordItemId: target.id,
  };

  const afterTrash = simulateTrashPreviewItem(withSelection, target.id);
  assert.equal(afterTrash.items.length, 17);
  assert.equal(afterTrash.items.some((i) => i.id === target.id), false);
  assert.equal(afterTrash.selectedIds.includes(target.id), false);
  // Switches quick record to remaining sibling edition of same work
  assert.equal(afterTrash.quickRecordItemId, 'prev-cat-01');
  assert.equal(afterTrash.lastTrashed?.item.copyCode, 'EX-007');

  const restored = undoSimulatedTrash(afterTrash);
  assert.equal(restored.items.length, 18);
  assert.equal(restored.items[6].copyCode, 'EX-007');
  assert.equal(restored.lastTrashed, null);
});

test('clampCoverWidth and simulateStatusUpdate stay bounded and immutable', () => {
  assert.equal(clampCoverWidth(50), COVER_WIDTH_MIN);
  assert.equal(clampCoverWidth(400), COVER_WIDTH_MAX);
  assert.equal(clampCoverWidth(180), 180);

  const state = createInitialLibraryPreviewState();
  const updated = simulateStatusUpdate(state, 'prev-cat-02', 'lendo');
  assert.equal(updated.items.find((i) => i.id === 'prev-cat-02')?.status, 'lendo');
  assert.equal(state.items.find((i) => i.id === 'prev-cat-02')?.status, 'nao_lido');
});

test('groupFilteredPreviewWorks groups 18 exemplares into 16 works with multi-copy editions ordered cleanly', () => {
  const state = createInitialLibraryPreviewState();
  const filtered = filterAndSortPreviewItems(state.items, createEmptyPreviewFilters(), 'recentes');
  const groups = groupFilteredPreviewWorks(filtered, state.items, 'recentes');

  assert.equal(groups.length, 16);

  const mares = groups.find((g) => g.workId === 'prev-work-mares')!;
  assert.equal(mares.exemplars.length, 2);
  assert.equal(mares.exemplars[0].copyCode, 'EX-001');
  assert.equal(mares.exemplars[0].locationCode, 'E01-P02');
  assert.equal(mares.exemplars[1].copyCode, 'EX-007');
  assert.equal(mares.exemplars[1].locationCode, 'E02-P03');
  assert.equal(mares.seriesLabel, 'Ciclo do Litoral · Vol. 1');

  const planalto = groups.find((g) => g.workId === 'prev-work-planalto')!;
  assert.equal(planalto.exemplars.length, 2);
  assert.equal(planalto.exemplars[0].copyCode, 'EX-003');
  assert.equal(planalto.exemplars[0].locationCode, 'E01-P04');
  assert.equal(planalto.exemplars[1].copyCode, 'EX-014');
  assert.equal(planalto.exemplars[1].locationCode, 'E09-P03');
});

test('groupFilteredPreviewWorks supports sorting by title, author, inclusion, and physical location', () => {
  const state = createInitialLibraryPreviewState();
  const emptyFilters = createEmptyPreviewFilters();

  const byTitle = groupFilteredPreviewWorks(
    filterAndSortPreviewItems(state.items, emptyFilters, 'titulo'),
    state.items,
    'titulo'
  );
  assert.equal(byTitle[0].title, 'A Casa das Jabuticabeiras');
  assert.equal(byTitle[byTitle.length - 1].title, 'Poemas do Cais');

  const byAuthor = groupFilteredPreviewWorks(
    filterAndSortPreviewItems(state.items, emptyFilters, 'autor'),
    state.items,
    'autor'
  );
  assert.equal(byAuthor[0].author, 'Afonso Peixoto');

  const byInclusion = groupFilteredPreviewWorks(
    filterAndSortPreviewItems(state.items, emptyFilters, 'recentes'),
    state.items,
    'recentes'
  );
  assert.equal(byInclusion[0].title, 'O Caderno das Marés');
  assert.equal(byInclusion[byInclusion.length - 1].title, 'Cadernos do Subsolo');

  const byLocation = groupFilteredPreviewWorks(
    filterAndSortPreviewItems(state.items, emptyFilters, 'localizacao'),
    state.items,
    'localizacao'
  );
  assert.equal(byLocation[0].sortLocation, 'E01-P02');
  // Works without location stay at the end
  assert.equal(byLocation[byLocation.length - 1].sortLocation, 'ZZZ');
});

test('toggleExpandedWorkId toggles work expansion immutably', () => {
  const first = toggleExpandedWorkId([], 'prev-work-mares');
  assert.deepEqual(first, ['prev-work-mares']);
  const second = toggleExpandedWorkId(first, 'prev-work-planalto');
  assert.deepEqual(second, ['prev-work-mares', 'prev-work-planalto']);
  const collapsed = toggleExpandedWorkId(second, 'prev-work-mares');
  assert.deepEqual(collapsed, ['prev-work-planalto']);
});

test('getReadingProgressSummary reports accurate pages and percentages across statuses', () => {
  const state = createInitialLibraryPreviewState();

  const reading = state.items.find((i) => i.copyCode === 'EX-001')!;
  const readingSummary = getReadingProgressSummary(reading);
  assert.equal(readingSummary.currentPage, 164);
  assert.equal(readingSummary.totalPages, 288);
  assert.equal(readingSummary.percent, 57);
  assert.match(readingSummary.headline, /164/);

  const finished = state.items.find((i) => i.copyCode === 'EX-003')!;
  const finishedSummary = getReadingProgressSummary(finished);
  assert.equal(finishedSummary.percent, 100);
  assert.equal(finishedSummary.headline, 'Leitura concluída');

  const unread = state.items.find((i) => i.copyCode === 'EX-002')!;
  const unreadSummary = getReadingProgressSummary(unread);
  assert.equal(unreadSummary.percent, 0);
  assert.equal(unreadSummary.currentPage, 0);

  const paused = state.items.find((i) => i.copyCode === 'EX-011')!;
  const pausedSummary = getReadingProgressSummary(paused);
  assert.equal(pausedSummary.currentPage, 112);
  assert.equal(pausedSummary.percent, 35);
});

test('getQuickRecordNeighbors navigates works cleanly in Lista even after switching exemplar, and items in Capas', () => {
  const state = createInitialLibraryPreviewState();
  const filtered = filterAndSortPreviewItems(state.items, createEmptyPreviewFilters(), 'recentes');
  const groups = groupFilteredPreviewWorks(filtered, state.items, 'recentes');

  // In Lista, O Caderno das Marés (work 0) has EX-001 (prev-cat-01) and EX-007 (prev-cat-07).
  // Switching to EX-007 and advancing to next must move to work 1: Cadernos de Inverno (prev-cat-02).
  const fromSecondExemplar = getQuickRecordNeighbors('lista', filtered, groups, 'prev-cat-07');
  assert.equal(fromSecondExemplar.currentIndex, 0);
  assert.equal(fromSecondExemplar.totalCount, 16);
  assert.equal(fromSecondExemplar.prevId, null);
  assert.equal(fromSecondExemplar.nextId, 'prev-cat-02');

  const fromLastWork = getQuickRecordNeighbors(
    'lista',
    filtered,
    groups,
    groups[groups.length - 1].primaryItem.id
  );
  assert.equal(fromLastWork.nextId, null);
  assert.ok(fromLastWork.prevId !== null);

  // In Capas, navigation steps through filtered exemplares
  const fromFirstCover = getQuickRecordNeighbors('capas', filtered, groups, filtered[0].id);
  assert.equal(fromFirstCover.currentIndex, 0);
  assert.equal(fromFirstCover.totalCount, 18);
  assert.equal(fromFirstCover.prevId, null);
  assert.equal(fromFirstCover.nextId, filtered[1].id);
});

test('simulateStatusUpdate keeps currentPage coherent when changing reading status', () => {
  const state = createInitialLibraryPreviewState();
  const started = simulateStatusUpdate(state, 'prev-cat-02', 'lendo');
  const startedItem = started.items.find((i) => i.id === 'prev-cat-02')!;
  assert.equal(startedItem.status, 'lendo');
  assert.ok(startedItem.currentPage > 0 && startedItem.currentPage < startedItem.pages);

  const completed = simulateStatusUpdate(started, 'prev-cat-02', 'lido');
  const completedItem = completed.items.find((i) => i.id === 'prev-cat-02')!;
  assert.equal(completedItem.currentPage, completedItem.pages);

  const reset = simulateStatusUpdate(completed, 'prev-cat-02', 'nao_lido');
  const resetItem = reset.items.find((i) => i.id === 'prev-cat-02')!;
  assert.equal(resetItem.currentPage, 0);
});

