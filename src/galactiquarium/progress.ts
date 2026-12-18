import type { AquariumId } from './definitions.ts';

export type Clear = { completedAt: number; time: number; raised: number; collected: number };
type Progress = { version: 1; reef?: Clear; grotto?: Clear; advancedAt?: number };
type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>;
export const progressKey = 'galaxy-grown.galactiquarium.progress';

const empty = (): Progress => ({ version: 1 });
function number(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
function isClear(value: unknown): value is Clear {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<Clear>;
  return number(entry.completedAt) && number(entry.time) && number(entry.raised) && number(entry.collected);
}
function load(storage?: Storage): { progress: Progress; writable: boolean } {
  try {
    const raw = storage?.getItem(progressKey);
    if (raw == null) return { progress: empty(), writable: !!storage };
    const saved = JSON.parse(raw);
    if (saved?.version !== 1 || (saved.reef !== undefined && !isClear(saved.reef))
      || (saved.grotto !== undefined && (!saved.reef || !isClear(saved.grotto)))
      || (saved.advancedAt !== undefined && (!saved.reef || !number(saved.advancedAt)))) {
      return { progress: empty(), writable: false };
    }
    const { reef, grotto, advancedAt } = saved;
    return { progress: { version: 1, reef, grotto, advancedAt }, writable: true };
  } catch {
    return { progress: empty(), writable: false };
  }
}

export function openProgress(storage?: Storage) {
  const initial = load(storage);
  let current = initial.progress;
  let sessionOnly = !initial.writable;
  function update(change: (p: Progress) => void) {
    const { progress: stored, writable } = load(storage);
    current = { version: 1, reef: stored.reef ?? current.reef, grotto: stored.grotto ?? current.grotto,
      advancedAt: stored.advancedAt ?? current.advancedAt };
    change(current);
    sessionOnly = !writable;
    if (writable) {
      try { storage?.setItem(progressKey, JSON.stringify(current)); }
      catch { sessionOnly = true; }
    }
  }
  return {
    get current() { return current; },
    get sessionOnly() { return sessionOnly; },
    complete(id: AquariumId, clear: Clear) {
      update(p => { if (id === 'reef' || p.reef) p[id] ??= clear; });
    },
    advance(at: number) {
      update(p => { if (p.reef) p.advancedAt ??= at; });
    },
  };
}
