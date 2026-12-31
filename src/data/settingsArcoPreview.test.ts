import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCO_DIMENSIONS,
  buildArcoExportPreviewText,
  buildArcoTreeRows,
  buildHierarchyPath,
  createInitialSettingsArcoPreviewState,
  filterArcoTerms,
  findArcoHomonymForTag,
  findSimilarTermsForSuggestion,
  mergePersonalTags,
  simulateMergePreview,
  validateArcoTermDraft,
} from './settingsArcoPreview';

test('dimensões cobrem obra (R, V, G, T experimental), autoria (I, X, N sem pessoas) e edição (L)', () => {
  const byCode = new Map(ARCO_DIMENSIONS.map((d) => [d.code, d]));
  assert.equal(byCode.get('R')?.domain, 'obra');
  assert.equal(byCode.get('V')?.domain, 'obra');
  assert.equal(byCode.get('G')?.domain, 'obra');
  assert.equal(byCode.get('T')?.domain, 'obra');
  assert.equal(byCode.get('T')?.experimental, true);
  assert.equal(byCode.get('I')?.domain, 'autoria');
  assert.equal(byCode.get('X')?.domain, 'autoria');
  assert.equal(byCode.get('N')?.domain, 'autoria');
  assert.equal(byCode.get('I')?.vocabularyOnly, true);
  assert.equal(byCode.get('X')?.vocabularyOnly, true);
  assert.equal(byCode.get('N')?.vocabularyOnly, true);
  assert.equal(byCode.get('L')?.domain, 'edicao');

  const state = createInitialSettingsArcoPreviewState();
  const authorshipTerms = state.arcoTerms.filter((t) => ['I', 'X', 'N'].includes(t.dimension));
  assert.ok(authorshipTerms.length >= 6);
  for (const term of authorshipTerms) {
    assert.equal(term.usageCount, 0);
  }
});

test('13.02 mesclar duas grafias de tag pessoal preserva termo ARCO homônimo intacto', () => {
  const state = createInitialSettingsArcoPreviewState();
  const arcoBefore = state.arcoTerms.find((t) => t.code === 'R3.3');
  assert.ok(arcoBefore);

  const homonym = findArcoHomonymForTag('Família escolhida', state.arcoTerms);
  assert.equal(homonym?.code, 'R3.3');

  const preview = simulateMergePreview(
    state.tags,
    ['tag-familia-escolhida', 'tag-familia-sem-acento'],
    'Família escolhida'
  );
  assert.equal(preview.sourceTags.length, 2);
  assert.equal(preview.uniqueWorks.length, 4);
  assert.equal(preview.uniqueReadings.length, 3);

  const merged = mergePersonalTags(
    state.tags,
    ['tag-familia-escolhida', 'tag-familia-sem-acento'],
    'tag-familia-escolhida',
    'Família escolhida',
    'Dinâmicas favoritas',
    '#1e5641'
  );
  assert.equal(merged.length, state.tags.length - 1);
  assert.equal(merged.some((t) => t.id === 'tag-familia-sem-acento'), false);
  const survivor = merged.find((t) => t.id === 'tag-familia-escolhida');
  assert.equal(survivor?.workUsages.length, 4);
  assert.equal(survivor?.readingUsages.length, 3);

  const arcoAfter = state.arcoTerms.find((t) => t.code === 'R3.3');
  assert.deepEqual(arcoAfter, arcoBefore);
});

test('13.03 busca por R1 localiza Aproximação e tensão e preserva códigos com ponto e hífen', () => {
  const state = createInitialSettingsArcoPreviewState();
  const matches = filterArcoTerms(state.arcoTerms, 'R', 'R1', 'todas');
  assert.ok(matches.some((t) => t.code === 'R1' && t.name === 'Aproximação e tensão'));
  assert.ok(matches.some((t) => t.code === 'R1.1-a' && t.name === 'Só uma cama'));

  const treeRows = buildArcoTreeRows(state.arcoTerms, 'R', '', 'todas', ['arco-r1', 'arco-r1-1']);
  const codes = treeRows.map((r) => r.term.code);
  assert.ok(codes.includes('R1'));
  assert.ok(codes.includes('R1.1'));
  assert.ok(codes.includes('R1.1-a'));
  assert.ok(codes.includes('R2'));
  assert.ok(codes.includes('R3'));
  assert.ok(codes.includes('R4'));
});

test('13.04 valida código repetido, hierarquia circular e caminho hierárquico', () => {
  const state = createInitialSettingsArcoPreviewState();

  const duplicateCode = validateArcoTermDraft(
    {
      id: 'arco-r1-1',
      dimension: 'R',
      parentId: 'arco-r1',
      code: 'R2',
      name: 'Convivência forçada',
      synonyms: [],
    },
    state.arcoTerms
  );
  assert.equal(duplicateCode.hasBlockingErrors, true);
  assert.match(duplicateCode.codeError ?? '', /repetido/i);

  const selfParent = validateArcoTermDraft(
    {
      id: 'arco-r1',
      dimension: 'R',
      parentId: 'arco-r1',
      code: 'R1',
      name: 'Aproximação e tensão',
      synonyms: [],
    },
    state.arcoTerms
  );
  assert.equal(selfParent.hasBlockingErrors, true);
  assert.match(selfParent.hierarchyError ?? '', /circular/i);

  const descendantParent = validateArcoTermDraft(
    {
      id: 'arco-r1',
      dimension: 'R',
      parentId: 'arco-r1-1a',
      code: 'R1',
      name: 'Aproximação e tensão',
      synonyms: [],
    },
    state.arcoTerms
  );
  assert.equal(descendantParent.hasBlockingErrors, true);
  assert.match(descendantParent.hierarchyError ?? '', /descendente/i);

  const fixed = validateArcoTermDraft(
    {
      id: 'arco-r1-1a',
      dimension: 'R',
      parentId: 'arco-r1-1',
      code: 'R1.1-a',
      name: 'Só uma cama',
      synonyms: [],
    },
    state.arcoTerms
  );
  assert.equal(fixed.hasBlockingErrors, false);

  const path = buildHierarchyPath('arco-r1-1a', 'arco-r1-1', 'Só uma cama', 'R1.1-a', state.arcoTerms);
  assert.deepEqual(
    path.map((p) => p.code),
    ['R1', 'R1.1', 'R1.1-a']
  );
});

test('13.05 detecta termos semelhantes e gera prévia CSV das tabelas do ARCO', () => {
  const state = createInitialSettingsArcoPreviewState();
  const similar = findSimilarTermsForSuggestion('Memória oral e arquivo', 'T', state.arcoTerms);
  assert.ok(similar.some((t) => t.code === 'T-01'));

  const csv = buildArcoExportPreviewText(state.arcoTerms, 'R');
  assert.ok(csv.startsWith('dimensao;codigo;nome;categoria_superior;versao;situacao;usos_simulados'));
  assert.ok(csv.includes('R1.1-a'));
});
