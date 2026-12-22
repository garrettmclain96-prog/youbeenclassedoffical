import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialState, exportBackup, STORAGE_KEY } from './board-state.mjs';
import { writeBoardState, restoreBackupDurably } from './board-storage.mjs';

test('ordinary storage write succeeds and uses the existing key', () => {
  const state = initialState(); let saved;
  assert.equal(writeBoardState(state, () => ({setItem(key, value) { assert.equal(key, STORAGE_KEY); saved = JSON.parse(value); }})), true);
  assert.deepEqual(saved, JSON.parse(JSON.stringify(state)));
});
test('storage accessor and quota failures are caught', () => {
  assert.equal(writeBoardState(initialState(), () => {throw new Error('denied');}), false);
  assert.equal(writeBoardState(initialState(), () => ({setItem() {throw new Error('quota');}})), false);
});
test('valid backup is written before its state is returned', () => {
  const backup = exportBackup(initialState()); let saved;
  const result = restoreBackupDurably(backup, () => ({setItem(key, value) {assert.equal(key,STORAGE_KEY); saved = JSON.parse(value);}}));
  assert.ok(result.state);
  assert.deepEqual(JSON.parse(JSON.stringify(result.state)), saved);
});
test('failed backup persistence must not return a replacement state', () => {
  const result = restoreBackupDurably(exportBackup(initialState()), () => ({setItem(){throw new Error('quota');}}));
  assert.equal(result.storageError, true);
  assert.equal(result.state, undefined);
  assert.match(result.error, /current progress is unchanged/);
});
test('invalid backups never attempt a write', () => {
  let accessed = false;
  const result = restoreBackupDurably('bad JSON', () => {accessed = true; throw new Error('not expected');});
  assert.equal(accessed, false);
  assert.ok(result.error);
});
