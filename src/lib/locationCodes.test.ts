import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  OFFICIAL_BOOKCASES_CONFIG,
  OFFICIAL_LOCATIONS_REGISTRY,
} from '../data/officialLocations';
import {
  classifyScanInput,
  resolveBookcaseAndShelfIds,
} from './locationCodes';
import {
  applyAsyncLookupResult,
  createInitialIntakePreviewState,
  processSmartScan,
} from '../data/intakePreview';
import { SEED_BOOKCASES } from '../data/seed';

interface JsonAttachment {
  versao: number;
  simbologia: string;
  totalEstantes: number;
  totalPrateleiras: number;
  porCodigo: Record<
    string,
    {
      tipo: 'estante' | 'prateleira';
      estante: string;
      prateleira: string | null;
      temaImpresso: string;
    }
  >;
}

const attachmentPath = path.resolve(
  process.cwd(),
  'public/assets/aistudio/Acervo-81-enderecos_c43cf059.json'
);
const attachmentJson = JSON.parse(
  fs.readFileSync(attachmentPath, 'utf8')
) as JsonAttachment;
const all81Codes = Object.keys(attachmentJson.porCodigo);

test('official registry matches attached JSON byte-for-field with exactly 10 bookcases, 71 shelves and 81 codes', () => {
  assert.equal(attachmentJson.simbologia, 'CODE_128');
  assert.equal(attachmentJson.totalEstantes, 10);
  assert.equal(attachmentJson.totalPrateleiras, 71);
  assert.equal(all81Codes.length, 81);

  assert.equal(
    Object.keys(OFFICIAL_LOCATIONS_REGISTRY.porCodigo).length,
    all81Codes.length
  );
  assert.deepEqual(OFFICIAL_LOCATIONS_REGISTRY, attachmentJson);
  assert.equal(OFFICIAL_BOOKCASES_CONFIG.length, 10);
  assert.equal(
    OFFICIAL_BOOKCASES_CONFIG.reduce((sum, bc) => sum + bc.shelves.length, 0),
    71
  );
  assert.equal(SEED_BOOKCASES.length, 10);
  assert.equal(
    SEED_BOOKCASES.reduce((sum, bc) => sum + bc.shelves.length, 0),
    71
  );
});

test('recognizes every single one of the 81 official CODE_128 labels individually', () => {
  let estantesCount = 0;
  let prateleirasCount = 0;

  for (const code of all81Codes) {
    const expected = attachmentJson.porCodigo[code];
    const result = classifyScanInput(code);

    if (expected.tipo === 'estante') {
      estantesCount += 1;
      assert.equal(result.kind, 'estante', `Esperava estante para ${code}`);
      assert.equal(result.code, code);
      assert.equal(result.bookcaseCode, expected.estante);
      assert.equal(result.temaImpresso, expected.temaImpresso);
    } else {
      prateleirasCount += 1;
      assert.equal(result.kind, 'prateleira', `Esperava prateleira para ${code}`);
      assert.equal(result.code, code);
      assert.equal(result.bookcaseCode, expected.estante);
      assert.equal(result.shelfCode, expected.prateleira);
      assert.equal(
        result.shelfNumber,
        Number.parseInt((expected.prateleira ?? 'P0').replace(/^P/, ''), 10)
      );
      assert.equal(result.temaImpresso, expected.temaImpresso);

      // Verifica resolução para IDs reais independentemente do tema
      const resolved = resolveBookcaseAndShelfIds(
        SEED_BOOKCASES,
        result.bookcaseCode,
        result.shelfNumber
      );
      assert.ok(resolved.bookcaseId, `Sem bookcaseId para ${code}`);
      assert.ok(resolved.shelfId, `Sem shelfId para ${code}`);
    }
  }

  assert.equal(estantesCount, 10);
  assert.equal(prateleirasCount, 71);
});

test('handles lowercase, whitespace and preserves leading zeros and hyphens without treating labels as ISBN', () => {
  const lower = classifyScanInput('  e02-p05 \r\n');
  assert.equal(lower.kind, 'prateleira');
  assert.equal(lower.code, 'E02-P05');

  const spaced = classifyScanInput('e10 - p01');
  assert.equal(spaced.kind, 'prateleira');
  assert.equal(spaced.code, 'E10-P01');
  assert.equal(spaced.temaImpresso, 'Gibis da Turma da Mônica');

  const leadingZeroIsbn = classifyScanInput('0141036141');
  assert.equal(leadingZeroIsbn.kind, 'isbn');
  assert.equal(leadingZeroIsbn.isbn, '0141036141');
  assert.equal(leadingZeroIsbn.format, 'isbn10');
  assert.equal(leadingZeroIsbn.checksumValid, true);
  assert.equal(leadingZeroIsbn.isbn13, '9780141036144');

  const nonBookEan = classifyScanInput('7891000100103');
  assert.equal(nonBookEan.kind, 'ean_nao_bibliografico');
  assert.equal(nonBookEan.code, '7891000100103');

  const leadingZeroRetailEan = classifyScanInput('0012345678905');
  assert.equal(leadingZeroRetailEan.kind, 'ean_nao_bibliografico');
  assert.equal(leadingZeroRetailEan.code, '0012345678905');
  assert.equal(leadingZeroRetailEan.checksumValid, true);
});

test('rejects invalid location codes and never classifies them as ISBN or books', () => {
  const invalids = [
    'E00',
    'E11',
    'E99',
    'E01-P00',
    'E01-P09',
    'E07-P06',
    'E08-P06',
    'E09-P06',
    'E10-P09',
    'E1-P1',
    'E01P01',
  ];

  for (const code of invalids) {
    const res = classifyScanInput(code);
    assert.equal(res.kind, 'endereco_invalido', `Deveria rejeitar endereço ${code}`);
  }
});

test('continuous USB workflow preserves physical order, awaits shelf after bookcase-only scan, resumes shelf positions and ignores async lookup speed', () => {
  let state = createInitialIntakePreviewState();

  // 1) Ler apenas estante E01 -> aguarda prateleira e bloqueia cadastro de livro
  let res = processSmartScan(state, 'E01');
  state = res.state;
  assert.equal(state.defaults.bookcaseCode, 'E01');
  assert.equal(state.defaults.awaitingShelf, true);
  assert.equal(res.sound, 'awaiting_shelf');
  assert.equal(state.queue.length, 0);

  res = processSmartScan(state, '9788576573135');
  state = res.state;
  assert.equal(res.sound, 'error');
  assert.equal(res.event.kind, 'aguardando_prateleira');
  assert.equal(state.queue.length, 0);

  // 2) Ler E01-P01 diretamente -> nunca entra como livro na fila
  res = processSmartScan(state, 'E01-P01');
  state = res.state;
  assert.equal(state.defaults.bookcaseCode, 'E01');
  assert.equal(state.defaults.shelfNumber, 1);
  assert.equal(state.defaults.awaitingShelf, false);
  assert.equal(res.sound, 'location');
  assert.equal(state.queue.length, 0);

  // 3) Ler livro 1 e livro 2 rapidamente (posições 01 e 02)
  res = processSmartScan(state, '9788576573135');
  state = res.state;
  const firstId = res.queuedItemForLookup?.id;
  assert.ok(firstId);
  assert.equal(state.queue[0].locationCode, 'E01-P01');
  assert.equal(state.queue[0].positionOnShelf, 1);

  res = processSmartScan(state, '9788535914061');
  state = res.state;
  const secondId = res.queuedItemForLookup?.id;
  assert.ok(secondId);
  assert.equal(state.queue[1].locationCode, 'E01-P01');
  assert.equal(state.queue[1].positionOnShelf, 2);

  // 4) Consulta do livro 2 termina ANTES da consulta do livro 1 -> ordem e posições intactas
  state = applyAsyncLookupResult(state, secondId, {
    title: 'Capitães da Areia',
    authorName: 'Jorge Amado',
    pages: 280,
    source: 'Google Books',
  });
  state = applyAsyncLookupResult(state, firstId, {
    title: 'Duna',
    authorName: 'Frank Herbert',
    pages: 680,
    source: 'Open Library',
  });
  assert.equal(state.queue[0].title, 'Duna');
  assert.equal(state.queue[0].positionOnShelf, 1);
  assert.equal(state.queue[0].order, 1);
  assert.equal(state.queue[1].title, 'Capitães da Areia');
  assert.equal(state.queue[1].positionOnShelf, 2);
  assert.equal(state.queue[1].order, 2);

  // 5) Trocar para E01-P02 diretamente e cadastrar livro 3 (ISBN-10 com zero à esquerda) -> posição 01 em P02
  res = processSmartScan(state, 'E01-P02');
  state = res.state;
  assert.equal(state.defaults.shelfNumber, 2);
  res = processSmartScan(state, '0141036141');
  state = res.state;
  assert.equal(state.queue[2].locationCode, 'E01-P02');
  assert.equal(state.queue[2].positionOnShelf, 1);

  // 6) Retornar para E01-P01 -> continua automaticamente na posição 03
  res = processSmartScan(state, 'E01-P01');
  state = res.state;
  assert.equal(res.event.positionOnShelf, 3);
  res = processSmartScan(state, '9786555871234');
  state = res.state;
  assert.equal(state.queue[3].locationCode, 'E01-P01');
  assert.equal(state.queue[3].positionOnShelf, 3);

  // 7) Duplicidade detectada com som próprio
  res = processSmartScan(state, '9788576573135');
  state = res.state;
  assert.equal(res.sound, 'duplicate');
  assert.equal(state.queue[4].status, 'repetido');

  // 8) Etiqueta inválida nunca vira livro
  const lengthBefore = state.queue.length;
  res = processSmartScan(state, 'E07-P06');
  state = res.state;
  assert.equal(res.sound, 'error');
  assert.equal(state.queue.length, lengthBefore);
});

test('all 81 official codes can be scanned sequentially in the USB reader without creating a single book', () => {
  let state = createInitialIntakePreviewState();
  for (const code of all81Codes) {
    const res = processSmartScan(state, code);
    state = res.state;
    assert.ok(
      res.sound === 'location' || res.sound === 'awaiting_shelf',
      `Som inesperado para etiqueta oficial ${code}: ${res.sound}`
    );
  }
  assert.equal(state.queue.length, 0);
});
