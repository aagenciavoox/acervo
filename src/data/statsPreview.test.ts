import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPLORE_COOCCURRENCE_IMORTALIDADE_LUTO,
  STATS_AUTHORS,
  STATS_BOOKCASES,
  STATS_COPIES,
  STATS_EDITIONS,
  STATS_REPRESENTATION,
  STATS_SERIES,
  STATS_WORKS,
  computeDiversityReport,
  computeGenresReport,
  computePivotTable,
  computeReadingBehavior,
  computeSeriesHealth,
  computeShelfOccupancy,
  computeUnitPageStats,
  getSharedThemeWorks,
  getSharedTropeWorks,
  isPivotCombinationCompatible,
} from './statsPreview';

test('11.01 Visão geral: obra com 2 edições e 3 cópias altera totais e páginas por unidade e sinaliza ausência', () => {
  const uiEditions = STATS_EDITIONS.filter((e) => e.workId === 'sw-ultimo-inverno');
  const uiCopies = STATS_COPIES.filter((c) => c.workId === 'sw-ultimo-inverno');
  assert.equal(uiEditions.length, 2);
  assert.equal(uiCopies.length, 3);

  const byWorks = computeUnitPageStats('obras');
  const byEditions = computeUnitPageStats('edicoes');
  const byCopies = computeUnitPageStats('exemplares');

  assert.equal(byWorks.totalCount, STATS_WORKS.length);
  assert.equal(byEditions.totalCount, STATS_EDITIONS.length);
  assert.equal(byCopies.totalCount, STATS_COPIES.length);
  assert.ok(byEditions.totalPages > byWorks.totalPages);
  assert.ok(byCopies.totalPages > byEditions.totalPages);
  assert.equal(byWorks.missingPagesCount, 1);
  assert.equal(byEditions.missingPagesCount, 1);
  assert.equal(byCopies.missingPagesCount, 1);
});

test('11.02 Autoria: Helena conta 1 pessoa no total, presença em Brasil e Portugal, e 3 obras na unidade Obras', () => {
  const byAuthors = computeDiversityReport('autores', 'tudo', 'disponivel');
  const natAuthors = byAuthors.find((d) => d.dimension === 'nacionalidade')!;
  assert.equal(natAuthors.eligibleTotal, STATS_AUTHORS.length);
  assert.equal(natAuthors.withDataTotal, 8);
  assert.equal(natAuthors.missingTotal, 2);

  const brBucket = natAuthors.buckets.find((b) => b.key === 'Brasil')!;
  const ptBucket = natAuthors.buckets.find((b) => b.key === 'Portugal')!;
  assert.ok(brBucket.authorIds.includes('sa-helena'));
  assert.ok(ptBucket.authorIds.includes('sa-helena'));
  assert.equal(ptBucket.owned, 1);

  const byWorks = computeDiversityReport('obras', 'tudo', 'disponivel');
  const natWorks = byWorks.find((d) => d.dimension === 'nacionalidade')!;
  const ptWorks = natWorks.buckets.find((b) => b.key === 'Portugal')!;
  assert.equal(ptWorks.owned, 3);
});

test('11.03 Representação: obra com representação e autoria sem informação pública mantém autoria inalterada', () => {
  const rep = STATS_REPRESENTATION.filter((r) => r.workId === 'sw-relicario-cinzas');
  assert.ok(rep.length >= 1);
  const author = STATS_AUTHORS.find((a) => a.id === 'sa-sm-duarte')!;
  assert.equal(author.hasPublicInfo, false);
  assert.equal(author.gender, null);
  assert.equal(author.ethnicIdentity, null);

  const div = computeDiversityReport('autores', 'tudo', 'disponivel');
  const genderDim = div.find((d) => d.dimension === 'genero')!;
  assert.equal(genderDim.withDataTotal, 7);
  assert.equal(genderDim.missingTotal, 3);
});

test('11.04 Gêneros: Poesia tem menor volume e maior percentual lido que Fantasia', () => {
  const byVolume = computeGenresReport('tudo', 'volume');
  const byPct = computeGenresReport('tudo', 'percentual');
  assert.equal(byVolume[0].genre, 'Fantasia');
  assert.ok(byPct.findIndex((g) => g.genre === 'Poesia') < byPct.findIndex((g) => g.genre === 'Fantasia'));
  const poesia = byPct.find((g) => g.genre === 'Poesia')!;
  const fantasia = byPct.find((g) => g.genre === 'Fantasia')!;
  assert.ok(poesia.ownedWorks < fantasia.ownedWorks);
  assert.ok(poesia.pctRead > fantasia.pctRead);
});

test('11.05 Temáticas: interseção Imortalidade × Luto coincide com conjunto de Explorar', () => {
  const shared = getSharedThemeWorks('st-imortalidade', 'st-luto');
  assert.equal(shared.length, 1);
  assert.equal(shared[0].title, 'O último inverno');
  assert.equal(EXPLORE_COOCCURRENCE_IMORTALIDADE_LUTO.length, 1);
  assert.equal(shared[0].title, EXPLORE_COOCCURRENCE_IMORTALIDADE_LUTO[0].title);
});

test('11.06 Tropes: obra com 3 exemplares conta uma única vez na interseção de dois tropes', () => {
  const shared = getSharedTropeWorks(['tr-casa', 'tr-narrador'], 'todos', 'todos', false);
  const uiCount = shared.filter((w) => w.id === 'sw-ultimo-inverno').length;
  assert.equal(uiCount, 1);
  assert.equal(shared.length, 2); // O último inverno e Mosteiro do sal
});

test('11.08 Comportamento de leitura: 1 obra concluída duas vezes gera 1 obra, 2 conclusões e 1 releitura', () => {
  const uiEvents = computeReadingBehavior('tudo');
  const allFinished = STATS_WORKS.filter((w) => w.status === 'lido');
  assert.equal(uiEvents.uniqueReadWorks, allFinished.length);
  assert.equal(uiEvents.totalCompletions, allFinished.length + 1);
  assert.equal(uiEvents.rereadsCount, 1);
});

test('11.09 Séries: Crônicas do Estuário está em publicação, em dia com publicados e não iniciada', () => {
  const estuario = STATS_SERIES.find((s) => s.id === 'ss-estuario')!;
  const health = computeSeriesHealth(estuario);
  assert.equal(health.editorialClosed, false);
  assert.equal(health.upToDateWithPublished, true);
  assert.equal(health.notStarted, true);
  assert.equal(health.ownedPublishedRequiredCount, 3);
  assert.equal(health.readPublishedRequiredCount, 0);
});

test('11.10 Estantes: E02-P01 e E02-P02 têm mesma largura e mesma contagem com ocupações distintas; P03 sem medidas', () => {
  const e02 = STATS_BOOKCASES.find((b) => b.code === 'E02')!;
  const p01 = computeShelfOccupancy(e02.shelves[0], {});
  const p02 = computeShelfOccupancy(e02.shelves[1], {});
  const p03 = computeShelfOccupancy(e02.shelves[2], {});

  assert.equal(p01.shelf.usableWidthCm, p02.shelf.usableWidthCm);
  assert.equal(p01.copies.length, 4);
  assert.equal(p02.copies.length, 4);
  assert.notEqual(p01.measuredWidthCm, p02.measuredWidthCm);
  assert.ok(p02.occupancyPct! > p01.occupancyPct!);
  assert.equal(p03.effectiveStatus, 'sem_medidas');
  assert.equal(p03.occupancyPct, null);
  assert.equal(p03.freeWidthCm, null);
});

test('11.11 Análises cruzadas: tabela dinâmica responde gênero e bloqueia combinações incompatíveis', () => {
  const rows = computePivotTable({
    unit: 'obras',
    rowDim: 'genero',
    period: 'tudo',
    genreFilter: 'todos',
  });
  assert.equal(rows[0].label, 'Fantasia');
  assert.equal(isPivotCombinationCompatible('obras', 'tenho_li_pct', 'soma_paginas').compatible, false);
  assert.equal(isPivotCombinationCompatible('edicoes', 'status', 'contagem').compatible, false);
  assert.equal(isPivotCombinationCompatible('obras', 'tenho_li_pct', 'contagem').compatible, true);
});
