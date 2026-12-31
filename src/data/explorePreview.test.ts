import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FilterGroup,
  PREVIEW_ARCO_TERMS,
  PREVIEW_WORKS,
  buildExploreGraph,
  computeLibraryVsReferencesCounts,
  computePreviewDiscoveries,
  computeTagLibraryEntries,
  computeTermPairCooccurrence,
  createDefaultFilterQuery,
  createInitialExplorePreviewState,
  describeFilterNode,
  getAllReferences,
  getAllTerms,
  getWorksMatchingAllTerms,
  runFilterQuery,
} from './explorePreview';

test('10.01: Imortalidade has 2 distinct works, combining with Luto yields 1 work (copies ignored)', () => {
  const imortalidadeWorks = getWorksMatchingAllTerms(PREVIEW_WORKS, ['arco-tema-imortalidade']);
  assert.equal(imortalidadeWorks.length, 2);
  assert.deepEqual(
    imortalidadeWorks.map((w) => w.title).sort(),
    ['Arquivo de amanhã', 'O último inverno']
  );

  const combined = getWorksMatchingAllTerms(PREVIEW_WORKS, [
    'arco-tema-imortalidade',
    'arco-tema-luto',
  ]);
  assert.equal(combined.length, 1);
  assert.equal(combined[0].title, 'O último inverno');
  assert.equal(combined[0].copiesCount, 2, 'Extra physical copy must exist in demo');

  const state = createInitialExplorePreviewState();
  const graph = buildExploreGraph({
    works: PREVIEW_WORKS,
    terms: getAllTerms(state),
    references: getAllReferences(state.customReferences),
    personalConnections: state.personalConnections,
    map: state.map,
  });
  const imortNode = graph.nodes.find((n) => n.id === 'arco-tema-imortalidade');
  assert.ok(imortNode);
  assert.equal(imortNode.workCount, 2, 'Duplicate copy must not count as a new work');
  assert.ok(graph.nodes.some((n) => n.id === 'arco-tema-memoria'));
  assert.ok(graph.nodes.some((n) => n.id === 'arco-tema-luto'));
  assert.ok(graph.nodes.some((n) => n.id === 'arco-sub-vampiros'));
});

test('10.02: Co-occurrence proportion is 1 of 3 works and manual links never alter it', () => {
  const before = computeTermPairCooccurrence(
    'arco-tema-imortalidade',
    'arco-tema-luto',
    PREVIEW_WORKS
  );
  assert.equal(before.sharedCount, 1);
  assert.equal(before.unionCount, 3);
  assert.equal(before.proportionPct, 33.3);

  const state = createInitialExplorePreviewState();
  const withManualLink = [
    ...state.personalConnections,
    {
      id: 'pc-manual-imort-luto',
      title: 'Ligação manual de teste',
      explanation: 'Teste de independência',
      tags: ['teste'],
      linkUrl: '',
      hasSpoiler: false,
      createdAt: '2026-12-20',
      referenceIds: [],
      termIds: ['arco-tema-imortalidade', 'arco-tema-luto'],
    },
  ];
  const graph = buildExploreGraph({
    works: PREVIEW_WORKS,
    terms: getAllTerms(state),
    references: getAllReferences(state.customReferences),
    personalConnections: withManualLink,
    map: { ...state.map, viewMode: 'global' },
  });

  const coocEdge = graph.edges.find(
    (e) =>
      e.kind === 'coocorrencia' &&
      ((e.source === 'arco-tema-imortalidade' && e.target === 'arco-tema-luto') ||
        (e.source === 'arco-tema-luto' && e.target === 'arco-tema-imortalidade'))
  );
  assert.ok(coocEdge);
  assert.equal(coocEdge.sharedWorkCount, 1);
  assert.equal(coocEdge.unionWorkCount, 3);

  const manualEdge = graph.edges.find(
    (e) => e.kind === 'pessoal' && e.personalConnectionId === 'pc-manual-imort-luto'
  );
  assert.ok(manualEdge, 'Manual association should render as its own distinct edge');
});

test('10.03: Searching Luto differentiates aviso, tema and personal tag; synonyms resolve', () => {
  const state = createInitialExplorePreviewState();
  const terms = getAllTerms(state);

  const lutoEntries = computeTagLibraryEntries(
    PREVIEW_WORKS,
    terms,
    state.personalConnections,
    'Luto',
    'todos'
  );
  assert.equal(lutoEntries.length, 3);
  const categories = lutoEntries.map((e) => `${e.term.origin}:${e.term.category}`).sort();
  assert.deepEqual(categories, ['arco:aviso', 'arco:tema', 'pessoal:tag_pessoal']);

  // ARCO entries must be read-only
  assert.equal(
    lutoEntries.filter((e) => e.term.origin === 'arco').every((e) => e.term.isReadOnly),
    true
  );
  // Personal tag must be editable
  assert.equal(
    lutoEntries.find((e) => e.term.origin === 'pessoal')?.term.isReadOnly,
    false
  );

  // Synonym search: "sangue" -> Vampiros
  const synEntries = computeTagLibraryEntries(
    PREVIEW_WORKS,
    terms,
    state.personalConnections,
    'sangue',
    'todos'
  );
  assert.ok(synEntries.some((e) => e.term.label === 'Vampiros'));
});

test('10.04: Nested query builder updates summary and results on OU->E and handles exclusions + coauthorship', () => {
  const termsById = new Map(PREVIEW_ARCO_TERMS.map((t) => [t.id, t]));
  const queryOu = createDefaultFilterQuery();
  const summaryOu = describeFilterNode(queryOu, termsById);
  assert.equal(
    summaryOu,
    'Fantasia E (Política OU Religião) EXCLUINDO Triângulo amoroso'
  );

  const resOuWithoutUnclassified = runFilterQuery(PREVIEW_WORKS, queryOu, {
    includeUnclassifiedOnExclude: false,
    samePersonCoauthorship: false,
  });
  const resOuWithUnclassified = runFilterQuery(PREVIEW_WORKS, queryOu, {
    includeUnclassifiedOnExclude: true,
    samePersonCoauthorship: false,
  });

  // Crônica de vidro has no trope classification -> toggled by includeUnclassifiedOnExclude
  assert.equal(
    resOuWithoutUnclassified.results.some((w) => w.id === 'w-cronica-vidro'),
    false
  );
  assert.equal(
    resOuWithUnclassified.results.some((w) => w.id === 'w-cronica-vidro'),
    true
  );
  // Coroa de cinzas has Triângulo amoroso -> always excluded
  assert.equal(
    resOuWithUnclassified.results.some((w) => w.id === 'w-coroa-cinzas'),
    false
  );

  // Swap OU -> E inside group
  const queryE: FilterGroup = {
    ...queryOu,
    children: queryOu.children.map((child) =>
      child.kind === 'group' && child.id === 'grp-pol-rel' ? { ...child, op: 'E' } : child
    ),
  };
  const summaryE = describeFilterNode(queryE, termsById);
  assert.equal(summaryE, 'Fantasia E (Política E Religião) EXCLUINDO Triângulo amoroso');
  const resE = runFilterQuery(PREVIEW_WORKS, queryE, {
    includeUnclassifiedOnExclude: false,
    samePersonCoauthorship: false,
  });
  assert.equal(resE.results.length, 1);
  assert.equal(resE.results[0].title, 'Torre de cobre');
  assert.ok(resE.results.length < resOuWithoutUnclassified.results.length);

  // Coauthorship same-person test: autora mulher + Brasil
  const authorQuery: FilterGroup = {
    id: 'grp-aut',
    kind: 'group',
    op: 'E',
    children: [
      { id: 'c1', kind: 'condition', field: 'autora_genero', operator: 'igual', value: 'feminino' },
      { id: 'c2', kind: 'condition', field: 'autora_pais', operator: 'igual', value: 'Brasil' },
    ],
  };
  const anyPerson = runFilterQuery(PREVIEW_WORKS, authorQuery, {
    includeUnclassifiedOnExclude: true,
    samePersonCoauthorship: false,
  });
  const samePerson = runFilterQuery(PREVIEW_WORKS, authorQuery, {
    includeUnclassifiedOnExclude: true,
    samePersonCoauthorship: true,
  });
  assert.equal(
    anyPerson.results.some((w) => w.id === 'w-mosteiro-sal'),
    true,
    'Without same-person rule, Nadia (woman, Lebanon) + Diego (man, Brazil) match'
  );
  assert.equal(
    samePerson.results.some((w) => w.id === 'w-mosteiro-sal'),
    false,
    'With same-person rule, Mosteiro do sal must be excluded'
  );
  assert.equal(
    samePerson.results.some((w) => w.id === 'w-coroa-cinzas'),
    true,
    'Coroa de cinzas has Clara Mendes (woman AND Brazil)'
  );
});

test('10.05: Removing a discovery criterion updates or invalidates the preview', () => {
  const full = computePreviewDiscoveries(PREVIEW_WORKS, PREVIEW_ARCO_TERMS, {});
  const rareFull = full.find((d) => d.id === 'disc-combinacoes-raras')!;
  assert.equal(rareFull.workIds.length, 2);

  const reduced = computePreviewDiscoveries(PREVIEW_WORKS, PREVIEW_ARCO_TERMS, {
    'disc-combinacoes-raras': ['c-scifi-rel'],
  });
  const rareReduced = reduced.find((d) => d.id === 'disc-combinacoes-raras')!;
  assert.equal(rareReduced.workIds.length, 1);

  const empty = computePreviewDiscoveries(PREVIEW_WORKS, PREVIEW_ARCO_TERMS, {
    'disc-combinacoes-raras': ['c-vampiros', 'c-scifi-rel'],
  });
  const rareEmpty = empty.find((d) => d.id === 'disc-combinacoes-raras')!;
  assert.equal(rareEmpty.workIds.length, 0);
});

test('10.06: External references never count as books; removing link preserves all items', () => {
  const state = createInitialExplorePreviewState();
  const refs = getAllReferences(state.customReferences);
  const counts = computeLibraryVsReferencesCounts(PREVIEW_WORKS, refs);

  assert.equal(counts.distinctBooks, PREVIEW_WORKS.length);
  assert.ok(counts.externalReferences >= 4);
  assert.equal(counts.byKind.filme, 1);
  assert.equal(counts.byKind.jogo, 1);

  const kaigenConn = state.personalConnections.find((c) => c.id === 'pc-kaigen-samurai-tsushima');
  assert.ok(kaigenConn);
  assert.equal(kaigenConn.explanation, '', 'Reason must start open for user to write');
  assert.equal(kaigenConn.referenceIds.length, 3);

  // Removing connection keeps all references untouched
  const afterRemoval = state.personalConnections.filter(
    (c) => c.id !== 'pc-kaigen-samurai-tsushima'
  );
  assert.equal(afterRemoval.length, state.personalConnections.length - 1);
  const refsAfter = getAllReferences(state.customReferences);
  assert.equal(refsAfter.length, refs.length);
  assert.ok(refsAfter.some((r) => r.title === 'A espada de Kaigen'));
  assert.ok(refsAfter.some((r) => r.title === 'Até o Último Samurai'));
  assert.ok(refsAfter.some((r) => r.title === 'Ghost of Tsushima'));
});
