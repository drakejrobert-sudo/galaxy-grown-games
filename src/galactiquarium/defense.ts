import { invasion, tank } from './definitions';
import { clamp, type Aquarium, type Point } from './rules';

type Mark = (index: number, p: Point, kind: string, text: string) => HTMLElement;

// Reuse the same bounded overlay pool as feeding and collection.
export function defense(s: Aquarium, mark: Mark, i: number) {
  const e = s.enemy;
  if (e) {
    const f = s.fish.find(f => f.id === e.target);
    if (f) {
      const time = Math.max(0, e.biteAt - s.time);
      const ring = mark(i++, f, 'prey', '');
      ring.style.setProperty('--arc', clamp(time / invasion.bite, 0, 1) * 360 + 'deg');
      mark(i++, { x: f.x, y: Math.max(35, f.y - 55) }, 'bite', Math.ceil(time) + 's');
    }
    const hp = mark(i++, { x: e.x, y: Math.max(16, e.y - 66) }, 'health', '');
    hp.style.setProperty('--hp', e.hp / invasion.health * 100 + '%');
  }
  if (s.shot && s.shot.until > s.time) {
    const dx = s.shot.x - tank.width / 2, dy = s.shot.y - tank.height;
    const beam = mark(i++, { x: tank.width / 2, y: tank.height }, 'beam', '');
    beam.style.setProperty('--angle', Math.atan2(dy, dx) + 'rad');
    beam.style.setProperty('--length', Math.hypot(dx, dy) / tank.width * 100 + '%');
    mark(i++, s.shot, 'spark', '✦');
  }
  for (const b of s.bursts) {
    const age = 1 - (b.until - s.time) / 0.8;
    for (let n = 0; n < 12; n++) {
      const a = n * Math.PI / 6, r = (80 + n % 3 * 30) * age;
      const p = { x: b.x + r * Math.cos(a), y: b.y + r * Math.sin(a) - age * 44 };
      const bit = mark(i++, p, b.kind, b.kind === 'eaten' ? '○' : '✦');
      bit.style.setProperty('--fade', String(1 - age));
    }
    mark(i++, { x: clamp(b.x, 145, 655), y: b.y }, 'effect', b.kind === 'eaten' ? 'Guppy eaten' : 'Reef safe!');
  }
  return i;
}
