import { barracuda, lasers, capacityUpgrades, chow, nextFoodTier, farewell, guppy, invasion, aquariums, thief, pellet, shop, species, star, tank, type AquariumId, type FoodTier, type InvaderKind, type Item, type Species } from './definitions.ts';

export type Point = { x: number; y: number };
type Drop = Point & { id: number; life: number; value: number };
type Pellet = Drop & { tier: FoodTier };
export type Fish = Point & {
  id: number; species: Species; vx: number; vy: number; target: Point; wander: number;
  hunt?: { prey: number; elapsed: number; heading: number; straightUntil: number };
  hunger: number; growth: number; next: number; yaw: number; phase: number;
};
type Invader = Point & {
  hp: number; heading: number; retreatAt: number; fireAt: number;
  held?: Point & { radius: number }; hitAt: number;
};
type Snapper = Invader & {
  kind: 'snapper'; target: number; phase: 'chase' | 'windup' | 'lunge' | 'recoil'; phaseAt: number;
};
type Thief = Invader & {
  kind: 'thief'; loot: Drop[]; haul: number; gate: Point; searchUntil?: number; exitAt?: number;
};
export type Aquarium = {
  laser: number; peaceful: boolean;
  aquarium: AquariumId; wave: number;
  seed: number; serial: number; time: number; credits: number; raised: number;
  meals: number; collected: number; foodTier: FoodTier; pelletLimit: number; parts: number;
  status: 'running' | 'paused' | 'won' | 'lost';
  nextWarning: number; arrival?: number; enemy?: Snapper | Thief;
  shot?: Point & { at: number; hit: boolean };
  bursts: (Point & { until: number; kind: 'eaten' | 'victory' | 'recovered' })[];
  farewells: { fish: Fish; until: number }[];
  ending: boolean;
  fish: Fish[]; food: Pellet[]; stars: Drop[];
  effects: (Point & { text: string; until: number })[];
};
export const step = 1 / 60;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const stage = (fish: Fish) => species[fish.species].growth.filter(n => fish.growth >= n).length;
export const ready = (fish: Fish) => fish.hunger >= species[fish.species].hungry;

function random(s: Aquarium) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}
function interval(s: Aquarium, kind: Species) {
  return species[kind].interval + species[kind].variation * random(s);
}
function addFish(s: Aquarium, kind: Species = 'guppy') {
  const x = 200 + random(s) * 400;
  const y = 155 + random(s) * 230;
  const turn = s.serial % 2 ? -1 : 1;
  s.fish.push({ id: ++s.serial, species: kind, x, y, vx: turn * 40, vy: 0, target: { x, y },
    wander: 0, yaw: turn > 0 ? 0 : -Math.PI, phase: s.serial, hunger: kind === 'barracuda' ? 0 : species[kind].hungry, growth: 0, next: interval(s, kind) });
}
export function createAquarium(seed: number, peaceful = false, aquarium: AquariumId = 'reef'): Aquarium {
  const level = aquariums[aquarium];
  const s: Aquarium = { laser: 0, peaceful, aquarium, wave: 0, seed, serial: 0, credits: level.credits, raised: 0, meals: 0, collected: 0,
    nextWarning: peaceful ? Infinity : invasion.calm, bursts: [], farewells: [], ending: false,
    time: 0, parts: 0, foodTier: 0, pelletLimit: pellet.max, status: 'running', fish: [], food: [], stars: [], effects: [] };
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
function nextCapacity(s: Aquarium) {
  return capacityUpgrades.find(upgrade => upgrade.limit > s.pelletLimit);
}

export function offer(s: Aquarium, item: typeof shop[number]) {
  if (item.id === 'laser') {
    const next = lasers[s.laser + 1];
    const reason = s.peaceful ? 'No invasions' : s.enemy ? 'Defending reef'
      : !next ? 'Max level' : next.price > s.credits ? 'Need credits' : '';
    return { name: (next ?? lasers[s.laser]).name, price: next?.price ?? 0, reason };
  }
  const part = aquariums[s.aquarium].parts[s.parts];
  const upgrade = chow[nextFoodTier(s.foodTier)];
  const capacity = nextCapacity(s);
  const name = item.id === 'capacity' ? `Pellets ${s.pelletLimit}` + (capacity ? ` → ${capacity.limit}` : '')
    : item.id === 'part' ? part?.name ?? 'Complete' : item.id === 'food' ? upgrade.name : item.name;
  const price = item.id === 'capacity' ? capacity?.price ?? 0
    : item.id === 'part' ? part?.price ?? 0 : item.id === 'food' ? (s.foodTier === 2 ? 0 : upgrade.price) : item.price;
  const reason = s.enemy ? 'Defending reef' : (item.id === 'fish' || item.id === 'idol' || item.id === 'barracuda') && s.fish.length >= guppy.max ? 'Tank full'
    : item.id === 'idol' && s.raised < species.idol.unlock ? 'Raise 1 adult'
    : item.id === 'capacity' && !capacity ? 'Max level'
    : item.id === 'food' && s.foodTier === 2 ? 'Max level'
    : item.id === 'part' && (!part || part.adults > s.raised) ? 'Locked'
    : price > s.credits ? 'Need credits' : '';
  return { name, price, reason };
}
export function buy(s: Aquarium, id: Item) {
  const item = shop.find(i => i.id === id)!;
  const { reason, price, name } = offer(s, item);
  if (reason || s.ending || s.status !== 'running') return reason;
  s.credits -= price;
  if (id === 'fish' || id === 'idol' || id === 'barracuda') {
    addFish(s, id === 'fish' ? 'guppy' : id);
    retarget(s);
  }
  if (id === 'laser') s.laser++;
  if (id === 'food') s.foodTier = nextFoodTier(s.foodTier);
  if (id === 'capacity') s.pelletLimit = nextCapacity(s)!.limit;
  if (id === 'part') s.parts++;
  outcome(s);
  if (id === 'capacity') return `Up to ${s.pelletLimit} pellets at once`;
  return name + (id === 'fish' || id === 'idol' || id === 'barracuda' ? ' joined!' : ' installed!');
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
export function canCollectDuringDefense(s: Aquarium, p: Point, radius: number) {
  return s.enemy?.kind === 'thief' && !!nearest(s.stars, p, radius);
}
export function interact(s: Aquarium, p: Point, radius: number) {
  if (s.status !== 'running' || s.ending || s.enemy?.kind === 'snapper') return '';
  const coin = nearest(s.stars, p, radius);
  if (coin) {
    s.stars.splice(s.stars.indexOf(coin), 1);
    s.credits += coin.value;
    s.collected += coin.value;
    effect(s, coin, '+' + coin.value);
    return '';
  }
  if (s.enemy) return '';
  if (s.credits < pellet.price) return 'Need more credits';
  if (s.food.length >= s.pelletLimit) return 'Wait for a pellet to clear';
  s.credits -= pellet.price;
  const food = chow[s.foodTier];
  s.food.push({ id: ++s.serial, x: clamp(p.x, tank.margin, tank.width - tank.margin),
    y: clamp(p.y, tank.margin, tank.floor), tier: s.foodTier, life: food.lifetime,
    value: food.nutrition });
  return '';
}

// Optimistic recovery budget. Food that misses and stars that expire are rechecked each tick.
function outcome(s: Aquarium) {
  const level = aquariums[s.aquarium];
  if (s.parts === level.parts.length) { s.status = 'won'; return; }
  const cash = s.stars.reduce((n, drop) => n + drop.value, s.credits);
  const final = level.parts[s.parts];
  if (s.parts === level.parts.length - 1 && s.raised >= final.adults && cash >= final.price) return;
  const hasProducer = s.fish.some(f => f.species !== 'barracuda');
  // A remaining meal or scheduled crystal can still finance a restart.
  // Recheck on every tick, including missed drops and starvation.
  if (s.fish.some(f => f.species === 'barracuda' &&
    (s.fish.length > 1 || f.next < barracuda.hungry || cash >= guppy.cost))) return;
  const balance = cash - (hasProducer ? 0 : guppy.cost);
  const meals = s.food.reduce((n, drop) => n + drop.value, 0)
    + Math.floor(balance / pellet.price) * chow[s.foodTier].nutrition;
  const reachable = hasProducer
    ? s.fish.some(f => f.species !== 'barracuda' && f.growth + meals >= species[f.species].growth[1])
    : meals >= guppy.growth[1];
  if (balance < 0 || !reachable) {
    // A final bite can leave living babies without an affordable route to adulthood.
    // Stop all input and warning timers while the loss animation finishes.
    s.enemy = undefined;
    s.arrival = undefined;
    if (s.farewells.length || s.bursts.length) s.ending = true;
    else s.status = 'lost';
  }
}

function swim(s: Aquarium, f: Fish) {
  const profile = species[f.species];
  if (!s.enemy) f.hunger += step;
  f.wander -= step;
  if (f.wander <= 0 || distance(f, f.target) < 35) {
    f.target = { x: 80 + random(s) * 640, y: 90 + random(s) * 380 };
    f.wander = 2 + random(s) * 4;
  }
  const predator = f.species === 'barracuda';
  if (predator && !s.enemy && f.hunger + 1e-9 >= barracuda.hungry && s.fish.length > 1) return;
  const food = !predator && !s.enemy && ready(f) ? nearest(s.food, f, Infinity) : undefined;
  const goal = food ?? f.target;
  const scale = (food ? profile.chase : profile.speed) / Math.max(20, distance(f, goal));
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
  f.phase += step * (6 + Math.min(profile.chase, Math.hypot(f.vx, f.vy)) / 30);
  if (Math.abs(f.vx) > 8) {
    const target = f.vx > 0 ? 0 : -Math.PI;
    f.yaw += clamp((target - f.yaw) * 10, -8, 8) * step;
  }
  f.x = clamp(f.x + f.vx * step, tank.margin, tank.width - tank.margin);
  f.y = clamp(f.y + f.vy * step, tank.margin, tank.floor);
  if (predator) {
    if (!s.enemy && f.hunger + 1e-9 < barracuda.hungry && f.hunger + 1e-9 >= f.next && s.stars.length < star.max) {
      s.stars.push({ id: ++s.serial, x: f.x, y: f.y, life: star.lifetime, value: barracuda.income });
      f.next += barracuda.interval;
    }
    return;
  }
  if (s.enemy?.kind === 'snapper') return;
  if (food && distance(f, food) <= 22 + stage(f) * 5) {
    s.meals++;
    s.food.splice(s.food.indexOf(food), 1);
    const before = stage(f);
    f.hunger = -(food.value - 1) * profile.hungry;
    f.growth = Math.min(profile.growth[1], f.growth + food.value);
    const after = stage(f);
    if (after === 2 && before < 2) s.raised++;
    effect(s, f, after === before ? '♥' : after === 2 ? 'Adult!' : 'Juvenile!');
  }
  if (f.hunger >= profile.starvation) {
    s.farewells.push({ fish: f, until: s.time + farewell });
  } else if (stage(f) === 2 && (f.next -= step) <= 0 && s.stars.length + (s.enemy?.kind === 'thief' ? s.enemy.loot.length : 0) < star.max) {
    s.stars.push({ id: ++s.serial, x: f.x, y: f.y, life: star.lifetime, value: profile.income });
    f.next = interval(s, f.species);
  }
}
// Fish IDs increase with purchase order, independent of growth and swim position.
function selectPrey(s: Aquarium, hunter: Fish) {
  let prey: Fish | undefined;
  for (const f of s.fish) {
    if (f === hunter) continue;
    if (!prey || species[f.species].cost < species[prey.species].cost ||
      (f.species === prey.species && f.id > prey.id)) prey = f;
  }
  if (!prey) hunter.hunt = undefined;
  else if (hunter.hunt?.prey !== prey.id) {
    // A purchase can redirect even a committed strike. Keep the original warning.
    const elapsed = hunter.hunt?.elapsed ?? 0;
    const heading = Math.atan2(prey.y - hunter.y, prey.x - hunter.x);
    hunter.hunt = { prey: prey.id, elapsed, heading, straightUntil: 0 };
  }
  return prey;
}

function retarget(s: Aquarium) {
  for (const f of s.fish) if (f.hunt) selectPrey(s, f);
}

function hunt(s: Aquarium, f: Fish) {
  const prey = selectPrey(s, f);
  const attack = f.hunt;
  if (prey && attack) {
    const sinceLaunch = attack.elapsed - barracuda.windup;
    const lunging = sinceLaunch >= -1e-9;
    const gap = distance(f, prey);
    const remaining = Math.max(0, gap - barracuda.bite);
    let travel = 0;
    if (!lunging) {
      // Line up and make room, then hold still for the two propulsive beats.
      attack.heading = Math.atan2(prey.y - f.y, prey.x - f.x);
      if (sinceLaunch < -barracuda.tailBeats)
        travel = -Math.min(barracuda.speed * step, Math.max(0, 115 - gap));
    } else {
      if (!attack.straightUntil) {
        // Lead a swimming fish briefly. Commit to this line for the initial burst.
        const lead = Math.min(barracuda.burst, remaining / barracuda.burstSpeed);
        attack.heading = Math.atan2(prey.y + prey.vy * lead - f.y, prey.x + prey.vx * lead - f.x);
        attack.straightUntil = attack.elapsed + lead;
      }
      if (attack.elapsed < attack.straightUntil) {
        const power = clamp(sinceLaunch / 0.09, 0, 1);
        travel = Math.min(remaining, step * (barracuda.chase + power * (barracuda.burstSpeed - barracuda.chase)));
      } else {
        // Close the remaining distance if the prey changed course.
        attack.heading = Math.atan2(prey.y - f.y, prey.x - f.x);
        travel = Math.min(remaining, barracuda.chase * step);
      }
    }
    attack.elapsed += step;
    f.phase += step * (lunging ? 19 : 8);
    f.x = clamp(f.x + Math.cos(attack.heading) * travel, tank.margin, tank.width - tank.margin);
    f.y = clamp(f.y + Math.sin(attack.heading) * travel, tank.margin, tank.floor);
    if (lunging && distance(f, prey) <= barracuda.bite + 1e-9) {
      s.fish.splice(s.fish.indexOf(prey), 1);
      f.hunger = 0;
      f.next = barracuda.interval;
      f.hunt = undefined;
      f.vx = Math.cos(attack.heading) * barracuda.speed;
      f.vy = Math.sin(attack.heading) * barracuda.speed;
      f.yaw = f.vx < 0 ? -Math.PI : 0;
      f.wander = 0;
      s.credits += barracuda.meal;
      s.meals++;
      effect(s, prey, '+' + barracuda.meal);
      return;
    }
  }
  if (!prey && f.hunger + 1e-9 >= barracuda.starvation) {
    s.fish.splice(s.fish.indexOf(f), 1);
    s.farewells.push({ fish: f, until: s.time + farewell });
  }
}

function fall(items: Drop[], speed: number) {
  for (const d of items) {
    d.y = Math.min(tank.floor, d.y + speed * step);
    d.life -= step;
  }
}
function withdraw(s: Aquarium) {
  s.enemy = undefined;
  s.arrival = undefined;
  s.nextWarning = s.time + invasion.calm;
}

export function nextInvader(s: Aquarium): InvaderKind {
  return s.aquarium === 'grotto' && s.wave % 2 === 0 ? 'thief' : 'snapper';
}
export const invaderHealth = (kind: InvaderKind) => kind === 'thief' ? thief.health : invasion.health;

function warn(s: Aquarium) {
  if (s.arrival === undefined) {
    if (s.time + 1e-9 >= s.nextWarning && s.fish.some(f => stage(f) === 2))
      s.arrival = s.time + invasion.warning;
    return;
  }
  if (!s.fish.length) return withdraw(s);
  if (s.time + 1e-9 < s.arrival) return;
  const kind = nextInvader(s);
  s.wave++;
  s.arrival = undefined;
  if (kind === 'thief') {
    const gate = { x: s.wave % 4 === 1 ? tank.margin : tank.width - tank.margin, y: tank.height / 2 };
    s.enemy = { ...gate, gate, kind, hp: thief.health, loot: [], haul: 0,
      heading: gate.x === tank.margin ? 0 : Math.PI, retreatAt: s.time + thief.duration,
      fireAt: s.time, hitAt: -Infinity };
    return;
  }
  const target = choosePrey(s);
  s.enemy = {
    kind,
    x: target.x < tank.width / 2 ? tank.width - tank.margin : tank.margin, y: tank.height / 2,
    target: target.id, hp: invasion.health, phase: 'chase', phaseAt: s.time,
    heading: target.x < tank.width / 2 ? Math.PI : 0,
    retreatAt: s.time + invasion.duration, fireAt: s.time, hitAt: -Infinity,
  };
}

// A press fires immediately. Subsequent shots share the same simulation clock.
export function defend(s: Aquarium, aim?: Point, radius = 0) {
  const e = s.enemy;
  if (!e) return;
  if (!aim || s.status !== 'running') { e.held = undefined; return; }
  const sustained = !!e.held;
  e.held = { x: aim.x, y: aim.y, radius };
  if (s.time + 1e-9 < e.fireAt) return;
  const laser = lasers[s.laser];
  // Carry fractional ticks for sustained fire without banking idle time.
  e.fireAt = (sustained && s.time - e.fireAt < step ? e.fireAt : s.time) + 1 / laser.rate;
  const hit = distance(e, aim) <= Math.max(e.kind === 'thief' ? thief.radius : invasion.radius, radius);
  s.shot = { x: aim.x, y: aim.y, at: s.time, hit };
  if (!hit) return;
  e.hitAt = s.time;
  e.hp = Math.max(0, e.hp - laser.damage);
  if (e.hp === 0) {
    if (e.kind === 'thief') {
      for (const [index, drop] of e.loot.entries()) {
        s.stars.push({ ...drop, x: clamp(e.x + (index - (e.loot.length - 1) / 2) * 38, tank.margin, tank.width - tank.margin),
          y: e.y, life: star.lifetime });
      }
    }
    s.bursts.push({ x: e.x, y: e.y, until: s.time + 0.8,
      kind: e.kind === 'thief' && e.loot.length ? 'recovered' : 'victory' });
    withdraw(s);
  }
}

function choosePrey(s: Aquarium) {
  return s.fish[Math.floor(random(s) * s.fish.length)];
}

function pursue(s: Aquarium, e: Snapper) {
  if (!s.fish.length || s.time + 1e-9 >= e.retreatAt) return withdraw(s);
  const setPhase = (phase: Snapper['phase']) => { e.phase = phase; e.phaseAt = s.time; };
  const elapsed = s.time - e.phaseAt;
  if (e.phase === 'recoil') {
    if (elapsed + 1e-9 < invasion.recoil) return;
    e.target = choosePrey(s).id;
    setPhase('chase');
  }
  let prey = s.fish.find(f => f.id === e.target);
  if (!prey) {
    prey = choosePrey(s);
    e.target = prey.id;
    setPhase('chase');
  }
  const d = distance(e, prey);
  if (d > 1 && e.phase !== 'lunge') e.heading = Math.atan2(prey.y - e.y, prey.x - e.x);
  const move = (max: number, stop: number) => {
    const travel = clamp(d - stop, -max * step, max * step) / Math.max(1, d);
    e.x = clamp(e.x + (prey.x - e.x) * travel, tank.margin, tank.width - tank.margin);
    e.y = clamp(e.y + (prey.y - e.y) * travel, tank.margin, tank.floor);
  };
  if (e.phase === 'chase') {
    if (d > invasion.windupRange) move(invasion.speed, invasion.windupRange);
    else setPhase('windup');
    return;
  }
  if (e.phase === 'windup') {
    // Hang just outside contact, jaws opening, before committing to the burst.
    move(invasion.speed * 0.65, invasion.windupGap);
    if (elapsed + 1e-9 >= invasion.windup) setPhase('lunge');
    return;
  }
  if (elapsed + 1e-9 >= invasion.lunge) {
    setPhase('recoil');
    return;
  }
  // The lunge uses the last wind-up direction. The jaws, not the body, catch prey.
  const dx = Math.cos(e.heading), dy = Math.sin(e.heading);
  e.x = clamp(e.x + dx * invasion.lungeSpeed * step, tank.margin, tank.width - tank.margin);
  e.y = clamp(e.y + dy * invasion.lungeSpeed * step, tank.margin, tank.floor);
  const jaws = { x: e.x + dx * invasion.jawOffset, y: e.y + dy * invasion.jawOffset };
  if (distance(jaws, prey) > invasion.biteRadius) return;
  s.bursts.push({ x: prey.x, y: prey.y, until: s.time + 0.8, kind: 'eaten' });
  s.fish.splice(s.fish.indexOf(prey), 1);
  if (!s.fish.length) withdraw(s);
  else setPhase('recoil');
}

function chaseCredits(s: Aquarium, e: Thief) {
  const target = nearest(s.stars.filter(d => d.value <= thief.cap - e.haul), e, Infinity);
  if (e.exitAt === undefined && (s.time + 1e-9 >= e.retreatAt || thief.cap - e.haul < guppy.income)) {
    e.exitAt = s.time + thief.exit;
  }
  if (e.exitAt === undefined) {
    if (target) e.searchUntil = undefined;
    else {
      e.searchUntil ??= s.time + thief.search;
      if (s.time + 1e-9 >= e.searchUntil) e.exitAt = s.time + thief.exit;
    }
  }
  const exit = { x: e.gate.x === tank.margin ? -28 : tank.width + 28, y: e.gate.y };
  if (e.exitAt !== undefined && (s.time + 1e-9 >= e.exitAt || distance(e, exit) <= 1)) {
    if (e.haul) effect(s, e, 'Escaped with ◆ ' + e.haul);
    return withdraw(s);
  }
  const centerX = clamp(e.gate.x, 185, tank.width - 185);
  const search = { x: centerX + Math.cos(s.time * 2.5) * 74, y: e.gate.y + Math.sin(s.time * 2.5) * 70 };
  const destination = e.exitAt !== undefined ? exit : target ?? search;
  const d = distance(e, destination);
  if (d > 1) {
    e.heading = Math.atan2(destination.y - e.y, destination.x - e.x);
    const travel = Math.min((e.exitAt === undefined ? thief.speed : thief.exitSpeed) * step, d);
    e.x += Math.cos(e.heading) * travel;
    e.y += Math.sin(e.heading) * travel;
  }
  if (target && e.exitAt === undefined && distance(e, target) <= thief.reach) {
    s.stars.splice(s.stars.indexOf(target), 1);
    e.loot.push(target);
    e.haul += target.value;
  }
}

export function tick(s: Aquarium) {
  if (s.status !== 'running') return;
  s.time += step;
  s.bursts = s.bursts.filter(b => b.until > s.time);
  s.farewells = s.farewells.filter(f => f.until > s.time);
  s.effects = s.effects.filter(e => e.until > s.time);
  if (s.ending) {
    if (!s.bursts.length && !s.farewells.length) s.status = 'lost';
    return;
  }
  if (s.enemy) {
    const enemy = s.enemy;
    if (enemy.kind === 'thief') {
      fall(s.stars, star.speed);
      s.stars = s.stars.filter(d => d.life > 0);
    }
    for (const f of s.fish) swim(s, f);
    // Defensive fire wins ties with a bite, pickup theft or escape.
    if (enemy.held) defend(s, enemy.held, enemy.held.radius);
    if (s.enemy === enemy) {
      if (enemy.kind === 'thief') chaseCredits(s, enemy);
      else pursue(s, enemy);
    }
    // Carried drops can still be recovered. Wait for the thief to leave before ruling out recovery.
    if (s.enemy?.kind !== 'thief') outcome(s);
    return;
  }
  fall(s.food, pellet.speed);
  fall(s.stars, star.speed);
  // Stable birth order resolves simultaneous claims. Eating wins a tie with starvation.
  for (const f of s.fish) swim(s, f);
  s.fish = s.fish.filter(f => f.species === 'barracuda' || f.hunger < species[f.species].starvation);
  // A previous hunter may have consumed a later one in this same tick.
  for (const f of [...s.fish]) {
    if (f.species === 'barracuda' && f.hunger + 1e-9 >= barracuda.hungry && s.fish.includes(f)) hunt(s, f);
  }
  retarget(s);
  s.food = s.food.filter(d => d.life > 0);
  s.stars = s.stars.filter(d => d.life > 0);
  outcome(s);
  if (!s.ending && s.status === 'running') warn(s);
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
