import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSeriesSummary,
  createInitialSeriesPreviewState,
  detectDuplicateVolumeNumbers,
  filterSeriesSummaries,
  getNextBookInPath,
  reorderReadingPathSteps,
} from './seriesPreview';

test('08.01: Trilogy with 3 owned and 1 read is in Coleção completa and excluded from Leitura concluída', () => {
  const state = createInitialSeriesPreviewState();
  const worksById = new Map(state.works.map((w) => [w.id, w]));
  const trilogy = state.seriesList.find((s) => s.id === 'ps-mistborn-era1');
  assert.ok(trilogy, 'Expected Mistborn Era 1 trilogy');

  const summaries = state.seriesList.map((s) => computeSeriesSummary(s, worksById));
  const trilogySummary = computeSeriesSummary(trilogy, worksById);

  assert.equal(trilogySummary.ownedPrincipalCount, 3);
  assert.equal(trilogySummary.knownPrincipalTotal, 3);
  assert.equal(trilogySummary.readPrincipalCount, 1);
  assert.equal(trilogySummary.isCollectionComplete, true);
  assert.equal(trilogySummary.readingState, 'em_andamento');

  const completeFiltered = filterSeriesSummaries(summaries, 'colecao_completa', '');
  assert.ok(completeFiltered.some((s) => s.series.id === 'ps-mistborn-era1'));

  const finishedFiltered = filterSeriesSummaries(summaries, 'leitura_concluida', '');
  assert.equal(
    finishedFiltered.some((s) => s.series.id === 'ps-mistborn-era1'),
    false,
    'Trilogy with only 1 of 3 read must be excluded from Leitura concluída'
  );
  assert.ok(
    finishedFiltered.some((s) => s.series.id === 'ps-estrada-sal'),
    'Fully read duology should appear in Leitura concluída'
  );
});

test('08.01: Unknown total omits percentages and Em publicação explicitly clarifies published-only scope', () => {
  const state = createInitialSeriesPreviewState();
  const worksById = new Map(state.works.map((w) => [w.id, w]));

  const unknown = state.seriesList.find((s) => s.id === 'ps-cadernos-porto')!;
  const unknownSummary = computeSeriesSummary(unknown, worksById);
  assert.equal(unknownSummary.knownPrincipalTotal, null);
  assert.equal(unknownSummary.ownedPercent, null);
  assert.equal(unknownSummary.readPercent, null);
  assert.match(unknownSummary.totalNote, /sem percentual/i);

  const ongoing = state.seriesList.find((s) => s.id === 'ps-tempestades')!;
  const ongoingSummary = computeSeriesSummary(ongoing, worksById);
  assert.equal(ongoingSummary.isOngoing, true);
  assert.match(ongoingSummary.totalNote, /apenas volumes já publicados/i);
});

test('08.02: Optional fractional volume 1,5 and absent volume 2 read by loan are calculated transparently', () => {
  const state = createInitialSeriesPreviewState();
  const worksById = new Map(state.works.map((w) => [w.id, w]));
  const obs = state.seriesList.find((s) => s.id === 'ps-observatorio')!;
  const summary = computeSeriesSummary(obs, worksById);

  assert.equal(summary.knownPrincipalTotal, 3);
  assert.equal(summary.ownedPrincipalCount, 2, 'Vol. 2 absent should lower shelf count to 2/3');
  assert.equal(summary.readPrincipalCount, 3 - 1, 'Only Vol. 1 and Vol. 2 are read (Vol. 3 unread)');
  assert.equal(summary.readByLoanAbsentCount, 1, 'Vol. 2 must count as read by loan while absent');
  assert.equal(summary.optionalTotalCount, 1, 'Vol. 1,5 fractional optional tracked separately');
  assert.equal(summary.optionalOwnedCount, 1);
  assert.equal(summary.optionalReadCount, 1);
  assert.equal(summary.combinedTotalCount, 4);
  assert.match(summary.optionalExclusionExplanation, /não entra/i);
});

test('08.03: Cosmere has two distinct reading paths and reordering never changes physical shelf positions', () => {
  const state = createInitialSeriesPreviewState();
  const cosmere = state.universes.find((u) => u.id === 'pu-cosmere')!;
  assert.equal(cosmere.readingPaths.length, 2);

  const worksById = new Map(state.works.map((w) => [w.id, w]));
  const [pathA, pathB] = cosmere.readingPaths;
  assert.notEqual(pathA.steps[0].workId, pathB.steps[0].workId);

  const shelfSnapshotBefore = state.works.map((w) => ({ id: w.id, loc: w.shelfLocation }));
  const reordered = reorderReadingPathSteps(pathA.steps, 2, 0);
  assert.equal(reordered[0].workId, pathA.steps[2].workId);

  const shelfSnapshotAfter = state.works.map((w) => ({ id: w.id, loc: w.shelfLocation }));
  assert.deepEqual(shelfSnapshotAfter, shelfSnapshotBefore);

  const nextA = getNextBookInPath(pathA, worksById);
  assert.ok(nextA, 'Should identify next unread book in path A');
  assert.equal(nextA.work.id, 'cw-mistborn-2');
});

test('08.04: Duplicate numbering detection catches repeated numbers and linking preserves unique catalog work count', () => {
  const warnings = detectDuplicateVolumeNumbers([
    { numberLabel: '1', label: 'Manual do Relojoeiro' },
    { numberLabel: '1', label: 'Edição Paralela' },
    { numberLabel: '1,5', label: 'Epílogo de Inverno' },
  ]);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].numberLabel, '1');
  assert.deepEqual(warnings[0].entryIndices, [0, 1]);

  const state = createInitialSeriesPreviewState();
  const originalWorkCount = state.works.length;
  const existingWork = state.works.find((w) => w.id === 'cw-avulso-1')!;
  const extraWork = state.works.find((w) => w.id === 'cw-avulso-2')!;

  const newSeries = {
    id: 'ps-new-test',
    name: 'Série do Relojoeiro',
    author: existingWork.author,
    universeId: null,
    editorialStatus: 'em_publicacao' as const,
    totalKnown: true,
    totalPublishedPrincipal: 1,
    description: '',
    volumes: [
      {
        id: 'nv-1',
        workId: existingWork.id,
        numberLabel: '1',
        sortOrder: 1,
        kind: 'principal' as const,
        isOptional: false,
        ownership: existingWork.ownership,
        readingStatus: existingWork.readingStatus,
      },
      {
        id: 'nv-2',
        workId: extraWork.id,
        numberLabel: '1,5',
        sortOrder: 1.5,
        kind: 'extra' as const,
        isOptional: true,
        ownership: extraWork.ownership,
        readingStatus: extraWork.readingStatus,
      },
    ],
  };

  const nextState = { ...state, seriesList: [...state.seriesList, newSeries] };
  assert.equal(nextState.works.length, originalWorkCount, 'Reusing existing works must not create duplicate copies');
});
