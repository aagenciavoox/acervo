import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_BULK_LIST,
  appendScannedCode,
  computeSimulationSummary,
  createFiveItemAcceptanceQueue,
  createInitialIntakePreviewState,
  createInitialManualForm,
  createSamplePhotoBatch,
  filterQueueItems,
  findManualMatch,
  fixPhotoBatchItemCode,
  formatLocationCode,
  getBulkListSummary,
  getQueueCounts,
  normalizeBarcodePreservingZeros,
  parseBulkListLines,
  resetManualFormForNext,
  sendBulkListToQueue,
  undoLastReaderItem,
  updateBulkListLine,
  validateManualForm,
} from './intakePreview';

test('normaliza códigos preservando zeros iniciais', () => {
  assert.equal(normalizeBarcodePreservingZeros(' 00123-4567-8905 '), '0012345678905');
  assert.equal(normalizeBarcodePreservingZeros('978-85-359-0277-8'), '9788535902778');
});

test('cadastro manual permite gibi sem ISBN com título e número e mantém padrões na próxima ficha', () => {
  const initial = createInitialIntakePreviewState();
  const form = createInitialManualForm({
    bookcaseCode: 'E10',
    shelfNumber: 1,
    status: 'lido',
    keepDefaultsOnNext: true,
  });

  // Sem número e sem ISBN, gibi exige identificação complementar
  const invalidComic = { ...form, publicationKind: 'gibi' as const, title: 'Turma do Bairro', isbn: '', issueNumber: '' };
  assert.equal(validateManualForm(invalidComic).valid, false);
  assert.ok(validateManualForm(invalidComic).errors.issueNumber);

  // Com título e número, permite cadastrar sem ISBN
  const validComic = {
    ...invalidComic,
    issueNumber: 'Nº 42',
    author: 'R. Silva',
    publisher: 'Editora Exemplo',
    year: '2024',
  };
  assert.equal(validateManualForm(validComic).valid, true);
  assert.equal(findManualMatch(validComic, initial.queue), null);

  // Na próxima ficha, mantém apenas padrões escolhidos e limpa campos do título anterior
  const next = resetManualFormForNext(validComic, initial.defaults);
  assert.equal(next.bookcaseCode, 'E10');
  assert.equal(next.shelfNumber, 1);
  assert.equal(next.status, 'lido');
  assert.equal(next.title, '');
  assert.equal(next.issueNumber, '');
  assert.equal(next.author, '');
  assert.equal(next.isbn, '');
  assert.equal(next.publisher, '');
  assert.equal(next.year, '');
});

test('leitor USB contínuo preserva zeros, sinaliza repetido e conserva local dos itens anteriores', () => {
  let state = createInitialIntakePreviewState();
  state = {
    ...state,
    defaults: { bookcaseCode: 'E02', shelfNumber: 3, status: 'nao_lido', keepDefaultsOnNext: true },
  };

  // Três códigos seguidos
  state = appendScannedCode(state, '0012345678905', 'leitor_usb');
  state = appendScannedCode(state, '9786555871234', 'leitor_usb');
  state = appendScannedCode(state, '9788595081512', 'leitor_usb');

  // Repete o primeiro
  state = appendScannedCode(state, '0012345678905', 'leitor_usb');

  // Troca de prateleira para E10-P01 e lê outro
  state = {
    ...state,
    defaults: { ...state.defaults, bookcaseCode: 'E10', shelfNumber: 1 },
  };
  state = appendScannedCode(state, '9788551009994', 'leitor_usb');

  assert.equal(state.queue.length, 5);
  assert.equal(state.queue[0].code, '0012345678905');
  assert.equal(state.queue[0].locationCode, 'E02-P03');
  assert.equal(state.queue[3].status, 'repetido');
  assert.equal(state.queue[3].duplicateKind, 'na_fila');
  assert.equal(state.queue[3].locationCode, 'E02-P03');
  assert.equal(state.queue[4].locationCode, 'E10-P01');

  // Desfazer remove apenas a última leitura
  state = undoLastReaderItem(state);
  assert.equal(state.queue.length, 4);
  assert.equal(state.queue[0].locationCode, 'E02-P03');
});

test('lista em massa contabiliza vazias e duplicadas e preserva ordem ao corrigir uma linha', () => {
  const lines = parseBulkListLines(SAMPLE_BULK_LIST);
  const summary = getBulkListSummary(lines);

  assert.equal(summary.vazias, 2);
  assert.equal(summary.incompletos, 1);
  assert.equal(summary.duplicatasLista, 1);
  assert.equal(summary.duplicatasBiblioteca, 1);

  const line7 = lines[6]; // 978-85-123
  assert.equal(line7.status, 'incompleto');

  const updated = updateBulkListLine(lines, line7.id, '978-85-510-0999-4');
  assert.equal(updated.length, lines.length);
  assert.equal(updated[0].normalizedCode, '9786555871234');
  assert.equal(updated[3].normalizedCode, '0012345678905');
  assert.equal(updated[6].status, 'reconhecido');
  assert.equal(updated[6].matchedTitle, 'Observatório do Sul');

  const state = sendBulkListToQueue({
    ...createInitialIntakePreviewState(),
    listLines: updated,
  });
  assert.equal(state.queue.length, 6);
  assert.equal(state.queue[0].code, '9786555871234');
  assert.equal(state.queue[2].code, '0012345678905');
});

test('lote de fotos permite corrigir foto ilegível do meio sem perder as outras', () => {
  const initial = createInitialIntakePreviewState();
  const batch = createSamplePhotoBatch(initial.defaults);
  assert.equal(batch.length, 3);
  assert.equal(batch[0].status, 'encontrado');
  assert.equal(batch[1].status, 'ilegivel');
  assert.equal(batch[2].status, 'encontrado');

  const fixed = fixPhotoBatchItemCode(batch, batch[1].id, '978-85-422-1888-6');
  assert.equal(fixed.length, 3);
  assert.equal(fixed[0].code, '9786555871234');
  assert.equal(fixed[1].status, 'encontrado');
  assert.equal(fixed[1].code, '9788542218886');
  assert.equal(fixed[1].title, 'A Ponte da Névoa');
  assert.equal(fixed[2].code, '9788595081512');
});

test('fila de cinco itens explica todos os destinos e permite recuperar pendências', () => {
  const defaults = { bookcaseCode: 'E10', shelfNumber: 1, status: 'nao_lido' as const, keepDefaultsOnNext: true };
  const queue = createFiveItemAcceptanceQueue(defaults);
  const counts = getQueueCounts(queue);

  assert.equal(counts.todos, 5);
  assert.equal(counts.prontos, 2);
  assert.equal(counts.repetidos, 1);
  assert.equal(counts.repetidosBiblioteca, 1);
  assert.equal(counts.preencher, 1);
  assert.equal(counts.erros, 1);

  const summary = computeSimulationSummary(queue);
  assert.equal(
    summary.toRegisterNew +
      summary.toRegisterExtraCopy +
      summary.skippedDuplicates +
      summary.pendingIncomplete +
      summary.errors,
    5
  );
  assert.equal(summary.skippedDuplicates, 1); // padrão é pular duplicado

  assert.equal(filterQueueItems(queue, 'preencher').length, 1);
  assert.equal(filterQueueItems(queue, 'erros').length, 1);
  assert.equal(formatLocationCode('E10', 1), 'E10-P01');
});
