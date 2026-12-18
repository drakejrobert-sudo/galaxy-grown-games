import test from 'node:test';
import assert from 'node:assert/strict';
import { openProgress, progressKey } from '../src/galactiquarium/progress.ts';

const first = { completedAt: 1000, time: 173.5, raised: 4, collected: 2150 };
const second = { ...first, completedAt: 2000, time: 130 };

function storage(raw?: string) {
  const items = new Map<string, string>();
  if (raw) items.set(progressKey, raw);
  return { getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); } };
}

test('first clear survives reload, replay and separate advancement', () => {
  const disk = storage();
  const initial = openProgress(disk);
  initial.advance(10);
  initial.complete('grotto', first);
  assert.deepEqual(JSON.parse(disk.getItem(progressKey)!), { version: 1 });
  initial.complete('reef', first);
  const afterReload = openProgress(disk);
  assert.deepEqual(afterReload.current.reef, first);
  assert.equal(afterReload.current.advancedAt, undefined);
  afterReload.complete('reef', second);
  initial.advance(3000);
  afterReload.advance(4000);
  afterReload.complete('grotto', second);
  assert.deepEqual(openProgress(disk).current, { version: 1, reef: first, grotto: second, advancedAt: 3000 });
});

test('unavailable, corrupt or newer storage allows a session without overwriting existing data', () => {
  for (const raw of ['{', '{"version":4,"other":"preserve"}', '{"version":1,"advancedAt":1}']) {
    const disk = storage(raw);
    const progress = openProgress(disk);
    progress.complete('reef', first);
    progress.advance(2000);
    assert.equal(progress.sessionOnly, true);
    assert.equal(progress.current.advancedAt, 2000);
    assert.deepEqual(progress.current.reef, first);
    assert.equal(disk.getItem(progressKey), raw);
  }
  const full = { ...storage(), setItem() { throw new Error('quota'); } };
  const progress = openProgress(full);
  progress.complete('reef', first);
  progress.advance(2000);
  assert.equal(progress.sessionOnly, true);
  assert.deepEqual(progress.current.reef, first);
  assert.equal(progress.current.advancedAt, 2000);
});
