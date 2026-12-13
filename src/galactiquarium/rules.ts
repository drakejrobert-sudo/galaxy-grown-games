import { guppy, level, pellet, shop, star, tank, type Item } from './definitions.ts';

export type Point = { x: number; y: number };
type Drop = Point & { id: number; life: number; value: number };
export type Fish = Point & {
  id: number; vx: number; vy: number; target: Point; wander: number;
  hunger: number; growth: number; next: number; yaw: number; phase: number;
};
export type Aquarium = {
  seed: number; serial: number; time: number; credits: number; raised: number;
  meals: number; collected: number; enhanced: boolean; parts: number;
  status: 'running' | 'paused' | 'won' | 'lost';
  fish: Fish[]; food: Drop[]; stars: Drop[];
  effects: (Point & { text: string; until: number })[];
};
export const step = 1 / 60;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const stage = (fish: Fish) => guppy.growth.filter(n => fish.growth >= n).length;
export const ready = (fish: Fish) => fish.hunger >= guppy.hungry;

function random(s: Aquarium) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function interval(s: Aquarium) { return guppy.interval + guppy.variation * random(s); }
function addFish(s: Aquarium) {
  const x = 200 + random(s) * 400;
  const y = 155 + random(s) * 230;
  const turn = s.serial % 2 ? -1 : 1;
  s.fish.push({ id: ++s.serial, x, y, vx: turn * 40, vy: 0, target: { x, y },
    wander: 0, yaw: turn > 0 ? 0 : -Math.PI, phase: s.serial, hunger: guppy.hungry, growth: 0, next: interval(s) });
}
export function createAquarium(seed: number): Aquarium {
  const s: Aquarium = { seed, serial: 0, credits: level.credits, raised: 0, meals: 0, collected: 0,
    time: 0, parts: 0, enhanced: false, status: 'running', fish: [], food: [], stars: [], effects: [] };
  for (let i = 0; i < level.fish; i++) {
    addFish(s);
    Object.assign(s.fish[i], { x: 240 + i * 320, y: 230 + i * 100 });
  }
  return s;
}
function effect(s: Aquarium, p: Point, text: string) {
  if (s.effects.length >= 16) s.effects.shift();
  s.effects.push({ x: p.x, y: p.y, text, until: s.time + 1 });
}
export function offer(s: Aquarium, item: typeof shop[number]) {
  const part = level.parts[s.parts];
  const name = item.id === 'part' ? part?.name ?? 'Complete' : item.name;
  const price = item.id === 'part' ? part?.price ?? 0 : item.price;
  const reason = item.id === 'fish' && s.fish.length >= guppy.max ? 'Tank full'
    : item.id === 'food' && s.enhanced ? 'Installed'
    : item.id === 'part' && (!part || part.adults > s.raised) ? 'Locked'
    : price > s.credits ? 'Need credits' : '';
  return { name, price, reason };
}
export function buy(s: Aquarium, id: Item) {
  const item = shop.find(i => i.id === id)!;
  const { reason, price, name } = offer(s, item);
  if (reason || s.status !== 'running') return reason;
  s.credits -= price;
  if (id === 'fish') addFish(s);
  if (id === 'food') s.enhanced = true;
  if (id === 'part') s.parts++;
  outcome(s);
  return name + (id === 'fish' ? ' joined!' : ' installed!');
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest<T extends Point>(items: T[], p: Point, range: number) {
  let match: T | undefined;
  for (const item of items) {
    const d = distance(p, item);
    if (d < range) { match = item; range = d; }
  }
  return match;
}
export function interact(s: Aquarium, p: Point, radius: number) {
  if (s.status !== 'running') return '';
  const coin = nearest(s.stars, p, radius);
  if (coin) {
    s.stars.splice(s.stars.indexOf(coin), 1);
    s.credits += coin.value;
    s.collected += coin.value;
    effect(s, coin, '+' + coin.value);
    return '';
  }
  if (s.credits < pellet.price) return 'Need more credits';
  if (s.food.length >= pellet.max) return 'Wait for a pellet to clear';
  s.credits -= pellet.price;
  s.food.push({ id: ++s.serial, x: clamp(p.x, tank.margin, tank.width - tank.margin),
    y: clamp(p.y, tank.margin, tank.floor), life: pellet.lifetime,
    value: s.enhanced ? pellet.enhanced : pellet.nutrition });
  return '';
}

// Optimistic recovery budget. Food that misses and stars that expire are rechecked each tick.
function outcome(s: Aquarium) {
  if (s.parts === level.parts.length) { s.status = 'won'; return; }
  const cash = s.stars.reduce((n, drop) => n + drop.value, s.credits);
  const final = level.parts[s.parts];
  if (s.parts === level.parts.length - 1 && s.raised >= final.adults && cash >= final.price) return;
  const balance = cash - (s.fish.length ? 0 : guppy.cost);
  const best = Math.max(0, ...s.fish.map(f => f.growth));
  const meals = s.food.reduce((n, drop) => n + drop.value, 0)
    + Math.floor(balance / pellet.price) * (s.enhanced ? pellet.enhanced : pellet.nutrition);
  if (balance < 0 || best + meals < guppy.growth[1]) s.status = 'lost';
}

function swim(s: Aquarium, f: Fish) {
  f.hunger += step;
  f.wander -= step;
  if (f.wander <= 0 || distance(f, f.target) < 35) {
    f.target = { x: 80 + random(s) * 640, y: 90 + random(s) * 380 };
    f.wander = 2 + random(s) * 4;
  }
  const food = ready(f) ? nearest(s.food, f, Infinity) : undefined;
  const goal = food ?? f.target;
  const scale = (food ? guppy.chase : guppy.speed) / Math.max(20, distance(f, goal));
  let dx = (goal.x - f.x) * scale;
  let dy = (goal.y - f.y) * scale;
  if (!food) {
    dy += Math.sin(s.time * 2 + f.id) * 14;
    for (const other of s.fish) {
      if (other !== f && distance(f, other) < 85) {
        dx += f.x - other.x;
        dy += f.y - other.y;
      }
    }
  }
  const blend = step * (food ? 8 : 3);
  f.vx += (dx - f.vx) * blend;
  f.vy += (dy - f.vy) * blend;
  // Integrate the beat so speed changes never shift earlier cycles. Limit the
  // visual turn independently of steering, with a dead zone near zero velocity.
  f.phase += step * (6 + Math.min(guppy.chase, Math.hypot(f.vx, f.vy)) / 30);
  if (Math.abs(f.vx) > 8) {
    const target = f.vx > 0 ? 0 : -Math.PI;
    f.yaw += clamp((target - f.yaw) * 10, -8, 8) * step;
  }
  f.x = clamp(f.x + f.vx * step, tank.margin, tank.width - tank.margin);
  f.y = clamp(f.y + f.vy * step, tank.margin, tank.floor);
  if (food && distance(f, food) <= 22 + stage(f) * 5) {
    s.meals++;
    s.food.splice(s.food.indexOf(food), 1);
    const before = stage(f);
    f.hunger = -(food.value - 1) * guppy.hungry;
    f.growth = Math.min(guppy.growth[1], f.growth + food.value);
    const after = stage(f);
    if (after === 2 && before < 2) s.raised++;
    effect(s, f, after === before ? '♥' : after === 2 ? 'Adult!' : 'Juvenile!');
  }
  if (f.hunger >= guppy.starvation) {
    effect(s, f, 'Farewell');
  } else if (stage(f) === 2 && (f.next -= step) <= 0 && s.stars.length < star.max) {
    s.stars.push({ id: ++s.serial, x: f.x, y: f.y, life: star.lifetime, value: guppy.income });
    f.next = interval(s);
  }
}
function fall(items: Drop[], speed: number) {
  for (const d of items) {
    d.y = Math.min(tank.floor, d.y + speed * step);
    d.life -= step;
  }
}
export function tick(s: Aquarium) {
  if (s.status !== 'running') return;
  s.time += step;
  fall(s.food, pellet.speed);
  fall(s.stars, star.speed);
  // Stable birth order resolves simultaneous claims. Eating wins a tie with starvation.
  for (const f of s.fish) swim(s, f);
  s.fish = s.fish.filter(f => f.hunger < guppy.starvation);
  s.food = s.food.filter(d => d.life > 0);
  s.stars = s.stars.filter(d => d.life > 0);
  s.effects = s.effects.filter(e => e.until > s.time);
  outcome(s);
}

export function clock(s: Aquarium) {
  let remainder = 0;
  return (milliseconds: number) => {
    if (s.status !== 'running') return;
    if (milliseconds > 250) { s.status = 'paused'; return; }
    remainder += milliseconds * 0.001;
    while (remainder + 1e-10 >= step) { tick(s); remainder -= step; }
  };
}
