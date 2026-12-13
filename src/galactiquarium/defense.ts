import { invasion } from './definitions';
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
  if (s.shot) {
    const age = (s.time - s.shot.at) / (s.shot.hit ? 0.21 : 0.14);
    if (age < 1) {
      const burst = mark(i++, s.shot, s.shot.hit ? 'plasma hit' : 'plasma miss', '');
      burst.style.setProperty('--bloom', String(0.55 + age * 0.9));
      burst.style.setProperty('--fade', String((1 - age) ** 0.7));
    }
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
