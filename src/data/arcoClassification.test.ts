import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PREVIEW_CATALOG_ITEMS } from './libraryPreview';
import {
  ARCO_GROUPS,
  ARCO_TERMS,
  addPersonalTag,
  createArcoSuggestion,
  createInitialWorkArcoState,
  getArcoTermsForGroup,
  getEditionLanguageLabel,
  getVisibleArcoTreeRows,
  removeArcoTermSelection,
  removePersonalTag,
  toggleArcoTermSelection,
} from './arcoClassification';

test('exposes all six distinct ARCO groups in order', () => {
  assert.deepEqual(
    ARCO_GROUPS.map((g) => g.label),
    [
      'Gêneros e subgêneros',
      'Representação na história',
      'Tropes',
      'Atmosfera',
      'Temáticas',
      'Alertas de conteúdo',
    ]
  );
});

test('Luto exists as independent entries in Temáticas and Alertas and removing one preserves the other', () => {
  const mares = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.workId === 'prev-work-mares');
  assert.ok(mares);

  const initial = createInitialWorkArcoState(mares);
  assert.ok(initial.selections.tematicas.includes('tem-luto'));
  assert.ok(initial.selections.alertas.includes('ale-luto'));

  // Remove Luto from Alertas -> Temáticas must keep Luto
  const afterRemoveAlert = removeArcoTermSelection(initial.selections, 'alertas', 'ale-luto');
  assert.equal(afterRemoveAlert.alertas.includes('ale-luto'), false);
  assert.equal(afterRemoveAlert.tematicas.includes('tem-luto'), true);

  // Remove Luto from Temáticas -> Alertas (when still present) must keep Luto
  const afterRemoveTheme = removeArcoTermSelection(initial.selections, 'tematicas', 'tem-luto');
  assert.equal(afterRemoveTheme.tematicas.includes('tem-luto'), false);
  assert.equal(afterRemoveTheme.alertas.includes('ale-luto'), true);

  // Verify name precedes code conceptually and both carry distinct codes
  const temLuto = ARCO_TERMS.find((t) => t.id === 'tem-luto');
  const aleLuto = ARCO_TERMS.find((t) => t.id === 'ale-luto');
  assert.equal(temLuto?.name, 'Luto');
  assert.equal(temLuto?.code, 'TEM-024');
  assert.equal(aleLuto?.name, 'Luto');
  assert.equal(aleLuto?.code, 'ALE-012');
});

test('alert details stay concealed by default for safety', () => {
  const mares = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.workId === 'prev-work-mares');
  assert.ok(mares);
  const initial = createInitialWorkArcoState(mares);
  assert.equal(initial.revealedAlertDetails, false);
  assert.deepEqual(initial.revealedSpoilerTermIds, []);
});

test('ARCO search matches by name, code, and synonym while keeping parent context', () => {
  const tematicas = getArcoTermsForGroup('tematicas');

  // By code
  const byCode = getVisibleArcoTreeRows(tematicas, 'tem-024', []);
  assert.ok(byCode.some((r) => r.term.id === 'tem-luto' && !r.isContextParent));
  assert.ok(byCode.some((r) => r.term.id === 'tem-perda' && r.isContextParent));

  // By synonym without accents
  const bySynonym = getVisibleArcoTreeRows(tematicas, 'elaboracao da perda', []);
  assert.ok(bySynonym.some((r) => r.term.id === 'tem-luto'));

  // Unmatched query yields empty rows
  const empty = getVisibleArcoTreeRows(tematicas, 'termo-inexistente-xyz', []);
  assert.equal(empty.length, 0);
});

test('multi-selection and custom term suggestions stay isolated per group and mark suggestions experimental', () => {
  const mares = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.workId === 'prev-work-mares');
  assert.ok(mares);
  const initial = createInitialWorkArcoState(mares);

  const toggled = toggleArcoTermSelection(initial.selections, 'atmosfera', 'atm-misteriosa');
  assert.ok(toggled.atmosfera.includes('atm-misteriosa'));
  assert.equal(toggled.tematicas.includes('atm-misteriosa'), false);

  const sug = createArcoSuggestion(
    'atmosfera',
    {
      name: 'Salitre noturno',
      description: 'Clima úmido e silencioso à beira-mar.',
      synonymsText: 'maré baixa, brisa salgada',
      parentId: 'atm-contemplativa',
    },
    0
  );
  assert.ok(sug);
  const withSug = getArcoTermsForGroup('atmosfera', [sug]);
  const addedNode = withSug.find((t) => t.id === sug.id);
  assert.equal(addedNode?.name, 'Salitre noturno');
  assert.equal(addedNode?.experimental, true);
  assert.deepEqual(addedNode?.synonyms, ['maré baixa', 'brisa salgada']);

  const emptySug = createArcoSuggestion(
    'atmosfera',
    { name: '   ', description: '', synonymsText: '', parentId: null },
    0
  );
  assert.equal(emptySug, null);
});

test('personal tags add without duplicates and remove cleanly', () => {
  const tags = addPersonalTag(['Favorito do ano'], 'favorito do ano');
  assert.equal(tags.length, 1);

  const added = addPersonalTag(tags, 'Clube de janeiro');
  assert.deepEqual(added, ['Favorito do ano', 'Clube de janeiro']);

  const removed = removePersonalTag(added, 'Favorito do ano');
  assert.deepEqual(removed, ['Clube de janeiro']);
});

test('incomplete work starts with empty ARCO selections and empty personal tags', () => {
  const oficina = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.workId === 'prev-work-oficina');
  assert.ok(oficina);
  const initial = createInitialWorkArcoState(oficina);
  for (const group of ARCO_GROUPS) {
    assert.deepEqual(initial.selections[group.id], []);
  }
  assert.deepEqual(initial.personalTags, []);
});

test('edition language comes from the selected edition rather than assuming original language', () => {
  const ed1 = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.copyCode === 'EX-001');
  const ed2 = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.copyCode === 'EX-007');
  const subsolo = INITIAL_PREVIEW_CATALOG_ITEMS.find((i) => i.copyCode === 'EX-018');
  assert.ok(ed1 && ed2 && subsolo);

  assert.equal(getEditionLanguageLabel(ed1), 'Português (Brasil)');
  assert.equal(getEditionLanguageLabel(ed2), 'Português (Brasil) · edição revisada');
  assert.equal(getEditionLanguageLabel(subsolo), 'Bilíngue (Russo e Português)');
});
