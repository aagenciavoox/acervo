import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialLibraryPreviewState, getSiblingEditions } from './libraryPreview';
import {
  getConnectionsSplit,
  getCopyConditionInfo,
  getReadingCyclesSplit,
  getWorkFullRecordDetail,
  groupEditionsForFullRecord,
} from './fullRecordPreview';

test('groupEditionsForFullRecord groups sibling editions with physical copies and condition metadata', () => {
  const state = createInitialLibraryPreviewState();
  const maresSiblings = getSiblingEditions(state.items, 'prev-work-mares');
  const editions = groupEditionsForFullRecord(maresSiblings);

  assert.equal(editions.length, 2);
  assert.equal(editions[0].publisher, 'Editora Marítima');
  assert.equal(editions[0].copies.length, 1);
  assert.equal(editions[0].copies[0].item.copyCode, 'EX-001');
  assert.equal(editions[0].copies[0].item.locationCode, 'E01-P02');
  assert.equal(editions[0].copies[0].condition.conditionLabel, 'Ótimo estado');

  assert.equal(editions[1].publisher, 'Oficina Breve');
  assert.equal(editions[1].copies[0].item.copyCode, 'EX-007');
  assert.equal(editions[1].copies[0].item.locationCode, 'E02-P03');
  assert.equal(editions[1].copies[0].condition.conditionLabel, 'Estado de novo');
});

test('getReadingCyclesSplit cleanly separates first reading from each rereading', () => {
  const state = createInitialLibraryPreviewState();
  const planalto = state.items.find((i) => i.copyCode === 'EX-003')!;
  const detail = getWorkFullRecordDetail(planalto);
  const split = getReadingCyclesSplit(detail.readingCycles);

  assert.ok(split.firstReading !== null);
  assert.equal(split.firstReading?.kind, 'primeira');
  assert.equal(split.rereadings.length, 2);
  assert.equal(split.rereadings[0].cycleNumber, 1);
  assert.equal(split.rereadings[1].cycleNumber, 2);
});

test('getConnectionsSplit separates related works from external references and preserves spoiler notes', () => {
  const state = createInitialLibraryPreviewState();
  const mares = state.items.find((i) => i.copyCode === 'EX-001')!;
  const detail = getWorkFullRecordDetail(mares);
  const split = getConnectionsSplit(detail.connections);

  assert.equal(split.works.length, 2);
  assert.equal(split.externalRefs.length, 2);
  assert.ok(split.works.every((w) => w.reason.length > 0));
  assert.ok(split.externalRefs.every((r) => r.reason.length > 0));
  assert.ok(split.works.some((w) => Boolean(w.spoilerNote)));
});

test('incomplete work provides clean empty states for synopsis, notes, readings, and connections', () => {
  const state = createInitialLibraryPreviewState();
  const oficina = state.items.find((i) => i.copyCode === 'EX-015')!;
  const detail = getWorkFullRecordDetail(oficina);
  const condition = getCopyConditionInfo(oficina);

  assert.equal(detail.synopsis, null);
  assert.equal(detail.personalNotes, null);
  assert.equal(detail.readingCycles.length, 0);
  assert.equal(detail.connections.length, 0);
  assert.equal(condition.conditionLabel, 'Marcas leves de uso');
});
