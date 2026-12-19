import { clamp, invaderHealth, type Aquarium, type Point } from './rules';

type Mark = (index: number, p: Point, kind: string, text: string) => HTMLElement;

// Reuse the same bounded overlay pool as feeding and collection.
export function defense(s: Aquarium, mark: Mark, i: number) {
  const e = s.enemy;
  if (e) {
    const hp = mark(i++, { x: e.x, y: Math.max(16, e.y - 66) }, 'health', '');
    hp.style.setProperty('--hp', e.hp / invaderHealth(e.kind) * 100 + '%');
  }
  if (s.shot) {
    const age = (s.time - s.shot.at) / (s.shot.hit ? 0.21 : 0.14);
    if (age < 1) {
      const burst = mark(i++, s.shot, s.shot.hit ? 'plasma hit' : 'plasma miss', '');
      burst.classList.toggle('rapid', s.laser === 1);
      burst.classList.toggle('charged', s.laser === 2);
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
    // Leave the bite and health bar visible, even for vertical lunges.
    // Anchor to the burst so the label stays put if the Snapper disappears.
    const y = b.kind === 'eaten' ? b.y + (b.y < 230 ? 155 : -185) : b.y;
    const text = b.kind === 'eaten' ? 'Fish eaten' : b.kind === 'recovered' ? 'Loot recovered!' : 'Tank safe!';
    mark(i++, { x: clamp(b.x, 145, 655), y }, 'effect', text);
  }
  return i;
}
