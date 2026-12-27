import assert from 'node:assert/strict';
import test from 'node:test';
import { newWorkspace, readWorkspace, saveWorkspace, STORAGE_KEY } from '../src/app/board-storage.ts';

function mockStorage() {
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    }
  });
  return values;
}
test('first load creates a fresh independent workspace', () => {
  mockStorage();
  const first = readWorkspace();
  assert.equal(first.status, 'ready');
  assert.equal(first.workspace.tasks.length, 6);
  first.workspace.tasks[0].title = 'mutated';
  assert.equal(readWorkspace().workspace.tasks[0].title, 'Create onboarding analytics');
});
test('round trip preserves card edits and filters', () => {
  mockStorage();
  const workspace = newWorkspace();
  workspace.tasks[0].title = 'Ship analytics';
  workspace.tasks[0].status = 'Done';
  workspace.query = 'analytics';
  workspace.project = 'Growth OS';
  assert.equal(saveWorkspace(workspace), 'saved');
  assert.deepEqual(readWorkspace(), { workspace, status: 'saved' });
});
test('malformed, stale, invalid and duplicate cards recover to the seed', () => {
  const values = mockStorage();
  const data = { version: 1, ...newWorkspace() };
  for (const raw of ['{broken', JSON.stringify({ ...data, version: 2 }),
    JSON.stringify({ ...data, tasks: [{ ...data.tasks[0], priority: 'Urgent' }] }),
    JSON.stringify({ ...data, tasks: [data.tasks[0], data.tasks[0]] }),
    JSON.stringify({ ...data, tasks: [{ ...data.tasks[0], title: '   ' }] })]) {
    values.set(STORAGE_KEY, raw);
    assert.deepEqual(readWorkspace(), { workspace: newWorkspace(), status: 'recovered' });
  }
});
test('invalid filters are repaired separately from valid cards', () => {
  const values = mockStorage();
  const workspace = newWorkspace();
  workspace.tasks[0].title = 'Saved title';
  values.set(STORAGE_KEY, JSON.stringify({ version: 1, ...workspace, query: 99, project: 'Unknown' }));
  assert.deepEqual(readWorkspace(), { workspace, status: 'recovered' });
});
test('storage access or write denial gracefully retains session state', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { throw new Error('Storage disabled'); }
  });
  assert.equal(readWorkspace().status, 'unavailable');
  assert.equal(saveWorkspace(newWorkspace()), 'unavailable');
  mockStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: () => null, setItem: () => { throw new Error('Quota exhausted'); } }
  });
  assert.equal(readWorkspace().status, 'ready');
  assert.equal(saveWorkspace(newWorkspace()), 'unavailable');
});
