import test from 'node:test';
import assert from 'node:assert/strict';
import { buy, canCollectDuringDefense, clock, createAquarium, defend, interact, offer, nextInvader, ready, stage, step, tick } from '../src/galactiquarium/rules.ts';
import { flakeVisual } from '../src/galactiquarium/flake-visual.ts';
import { aquariums, chow, guppy, idol, invasion, pellet, shop, tank, thief } from '../src/galactiquarium/definitions.ts';

function run(seconds: number, collectEvery = 1, expand = true, aquarium: keyof typeof aquariums = 'reef') {
  const s = createAquarium(101, true, aquarium);
  for (let i = 0; i < seconds * 60 && s.status === 'running'; i++) {
    if (i % 30 === 0) {
      if (i % (collectEvery * 60) === 0) for (const d of [...s.stars]) interact(s, d, 30);
      const f = s.fish.find(ready);
      if (f && !s.food.length) interact(s, f, 30);
      if (expand && s.fish.length < 4 && s.credits >= 150) buy(s, 'fish');
      if (s.credits >= 300 && s.foodTier === 0) buy(s, 'food');
      if (s.credits >= 350) buy(s, 'part');
    }
    tick(s);
  }
  return s;
}

test('seeded movement stays inside the tank and ignores render cadence', () => {
  const a = createAquarium(9), b = createAquarium(9);
  const advance = clock(a), other = clock(b);
  for (let i = 0; i < 1200; i++) {
    advance(1000 / 30);
    other(1000 / 60);
    other(1000 / 60);
    for (const f of a.fish) {
      assert.ok(f.x >= tank.margin && f.x <= tank.width - tank.margin && f.y >= tank.margin && f.y <= tank.floor);
    }
  }
  assert.deepEqual(a, b);
  assert.notEqual(a.fish[0].x, 240);
  assert.ok(a.fish[0].hunger > guppy.warning);
});
test('hunger, pause, interruption, resume, starvation and restart', () => {
  const s = createAquarium(1), advance = clock(s);
  advance(251);
  assert.equal(s.status, 'paused');
  advance(100);
  interact(s, s.fish[0], 25);
  buy(s, 'fish');
  assert.equal(s.time, 0);
  assert.equal(s.credits, 200);
  s.status = 'running';
  advance(100);
  assert.ok(s.time > 0);
  for (let i = 0; i < 3600; i++) tick(s);
  assert.equal(s.fish.length, 0);
  assert.equal(s.status, 'running'); // Can restock.
  buy(s, 'fish');
  assert.equal(s.fish.length, 1);
  assert.deepEqual(createAquarium(1).fish.map(stage), [0, 0]);
});
test('meal takes priority over starvation and expiry, first fish wins tied claim', () => {
  const s = createAquarium(7);
  for (const f of s.fish) Object.assign(f, { x: 200, y: 200, hunger: 60 - step, growth: 1 });
  interact(s, s.fish[0], 25);
  s.food[0].life = step;
  tick(s);
  assert.equal(s.fish.length, 1);
  assert.equal(s.fish[0].id, 1);
  assert.equal(stage(s.fish[0]), 1);
  assert.equal(s.food.length, 0);
  assert.equal(s.credits, 195);
});
test('shop respects price, upgrade, capacity and objective locks', () => {
  const s = createAquarium(7);
  buy(s, 'food');
  assert.equal(s.foodTier, 0);
  s.credits = 2000;
  buy(s, 'part');
  buy(s, 'food');
  assert.equal(s.credits, 1750);
  interact(s, s.fish[0], 20);
  tick(s);
  assert.equal(stage(s.fish[0]), 1);
  for (let i = 0; i < 15; i++) buy(s, 'fish');
  assert.equal(s.fish.length, guppy.max);
  assert.equal(s.credits, 745);
  s.credits = 4;
  interact(s, s.fish[0], 20);
  assert.equal(s.credits, 4);
});
test('adult earns, collection wins over food placement and missed stars expire', () => {
  const s = createAquarium(2);
  const f = s.fish[0];
  f.growth = 4;
  f.next = step;
  interact(s, f, 22);
  tick(s);
  assert.equal(s.raised, 1);
  assert.equal(s.stars.length, 1);
  interact(s, s.stars[0], 22);
  assert.equal(s.food.length, 0);
  assert.equal(s.credits, 215);
  for (let i = 0; i < 660; i++) tick(s);
  assert.equal(s.stars.length, 1);
  const id = s.stars[0].id;
  for (let i = 0; i < 901; i++) tick(s);
  assert.ok(!s.stars.some(d => d.id === id));
});
test('recoverability includes food, remaining growth, fallen credits and final purchases', () => {
  const s = createAquarium(7);
  s.credits = 5;
  s.fish[0].growth = 4;
  interact(s, { x: 650, y: 520 }, 20);
  tick(s);
  assert.equal(s.status, 'running');
  s.food.length = 0;
  s.stars.push({ id: 10, x: 100, y: 100, life: 2, value: 20 });
  tick(s);
  assert.equal(s.status, 'running');
  s.stars[0].life = step;
  tick(s);
  assert.equal(s.status, 'lost');
  const end = createAquarium(1);
  Object.assign(end, { parts: 2, raised: 4, credits: 1000, fish: [] });
  buy(end, 'part');
  tick(end);
  assert.equal(end.status, 'won');
});
test('wasteful, attentive and delayed collection strategies have distinct outcomes', () => {
  const s = createAquarium(1);
  buy(s, 'fish');
  buy(s, 'fish');
  assert.equal(s.status, 'lost');
  const a = run(600), b = run(900, 20);
  assert.equal(a.status, 'won');
  assert.ok(a.foodTier > 0 && a.raised >= 4);
  assert.equal(b.status, 'won');
  assert.ok(b.time > a.time);
  assert.equal(run(600, 1, false).parts, 1);
});

test('pellets sink, attract a distant fish, expire and never exceed capacity', () => {
  const s = createAquarium(12);
  s.fish.length = 1;
  const f = s.fish[0];
  interact(s, { x: 700, y: 100 }, 22);
  for (let i = 0; i < 60; i++) tick(s);
  assert.ok(f.x > 300 && s.food[0].y > 100);
  for (let i = 0; i < 180; i++) tick(s);
  assert.equal(f.growth, 1);
  s.fish.length = 0;
  for (let i = 0; i < 10; i++) interact(s, { x: 350, y: 100 }, 22);
  assert.equal(s.food.length, 3);
  assert.equal(s.credits, 180);
  for (let i = 0; i < 721; i++) tick(s);
  assert.equal(s.food.length, 0);
});
test('no fish requires enough for a replacement and all five meals', () => {
  const s = createAquarium(33);
  s.fish.length = 0;
  s.credits = 125;
  tick(s);
  assert.equal(s.status, 'running');
  s.credits--;
  tick(s);
  assert.equal(s.status, 'lost');
});
test('closest star wins when touch targets overlap and the last collectible can fund a rescue', () => {
  const s = createAquarium(44);
  s.fish.length = 0;
  s.credits = 85;
  for (const id of [1, 2]) s.stars.push({ id, x: 100 + id * 10, y: 50, life: 1, value: 20 });
  tick(s);
  assert.equal(s.status, 'running');
  interact(s, { x: 122, y: 50 }, 40);
  assert.equal(s.stars[0].id, 1);
  interact(s, s.stars[0], 40);
  buy(s, 'fish');
  assert.equal(s.status, 'running');
  assert.equal(s.credits, 25);
});

test('late food reversals bound yaw and advance a continuous, speed-sensitive swim beat', () => {
  const s = createAquarium(4321);
  s.fish.length = 1;
  const f = s.fish[0];
  s.time = 360;
  Object.assign(f, { x: 410, y: 220, vx: 56, vy: 0, yaw: 0 });
  interact(s, { x: 80, y: 210 }, 22);
  assert.equal(s.meals, 0);
  let slowest = Infinity, fastest = 0;
  for (let i = 0; i < 180; i++) {
    const { phase, yaw } = f;
    tick(s);
    const delta = f.phase - phase;
    assert.ok(delta >= 6 * step - 1e-8 && delta <= 11.2 * step + 1e-8);
    assert.ok(Math.abs(f.yaw - yaw) <= 8 * step + 1e-8);
    slowest = Math.min(slowest, delta);
    fastest = Math.max(fastest, delta);
    if (i === 50) assert.ok(f.yaw < -3 && f.vx < 0);
  }
  assert.ok(fastest > 1.3 * slowest);
  assert.equal(s.meals, 1);
  assert.equal(s.food.length, 0);
});

test('missed pellets never count as bites and a contested pellet counts just once', () => {
  const s = createAquarium(60);
  const point = { x: 220, y: 180 };
  interact(s, point, 22);
  s.food[0].life = step;
  tick(s);
  assert.equal(s.meals, 0);
  s.fish.forEach(f => Object.assign(f, point));
  interact(s, point, 22);
  tick(s);
  assert.equal(s.meals, 1);
});

function advance(s: ReturnType<typeof createAquarium>, seconds: number) {
  for (let i = 0; i < Math.round(seconds / step); i++) tick(s);
}
function mature(peaceful = false, seed = 17) {
  const s = createAquarium(seed, peaceful);
  s.time = invasion.calm - 1;
  s.fish[0].growth = 5;
  s.raised = 1;
  return s;
}
function invaded(seed = 17) {
  const s = mature(false, seed);
  advance(s, 1 + invasion.warning);
  assert.ok(s.enemy);
  return s;
}

test('first warning needs a living adult, takes five seconds and respects pause and peaceful runs', () => {
  const s = mature(), quiet = mature(true);
  advance(quiet, 7);
  assert.equal(quiet.arrival, undefined);
  assert.equal(quiet.enemy, undefined);
  s.fish[0].growth = 4;
  advance(s, 2);
  assert.equal(s.arrival, undefined);
  s.fish[0].growth = 5;
  tick(s);
  assert.equal(s.arrival, s.time + 5);
  s.status = 'paused';
  const copy = structuredClone(s);
  advance(s, 10);
  assert.deepEqual(s, copy);
  s.status = 'running';
  advance(s, 5 - step);
  assert.equal(s.enemy, undefined);
  tick(s);
  assert.equal(s.enemy?.hp, 8);
});

test('defense freezes economy and hunger, misses are free and held shots share a cooldown', () => {
  const s = invaded(), e = s.enemy!;
  s.food.push({ id: 21, x: e.x, y: e.y, life: 1, value: 1, tier: 0 });
  s.stars.push({ id: 22, x: e.x, y: e.y, life: 1, value: 20 });
  const economy = () => [s.credits, s.food, s.stars, s.fish.map(f => [f.hunger, f.next])];
  const before = structuredClone(economy());
  buy(s, 'fish');
  interact(s, e, 30);
  defend(s, { x: 400, y: 0 });
  const missed = s.shot;
  assert.deepEqual(missed, { x: 400, y: 0, at: s.time, hit: false });
  defend(s, e);
  assert.equal(s.shot, missed, 'changing aim during cooldown does not emit a burst');
  advance(s, invasion.cooldown - step);
  assert.equal(e.hp, 8);
  tick(s);
  assert.equal(e.hp, 7);
  assert.equal(s.shot?.hit, true);
  assert.equal(s.shot?.at, s.time);
  defend(s);
  advance(s, 2);
  assert.equal(e.hp, 7);
  assert.deepEqual(economy(), before);
  assert.equal(s.fish.length, 2);
  s.status = 'paused';
  const copy = structuredClone(s);
  advance(s, 30);
  assert.deepEqual(s, copy);
});

function contactSetup(s: ReturnType<typeof invaded>, fish = s.fish[0]) {
  const e = s.enemy!;
  Object.assign(fish, { x: 400, y: 300, vx: 0, vy: 0, target: { x: 600, y: 300 }, wander: 10 });
  Object.assign(e, { target: fish.id, x: 339, y: 300, heading: 0, phase: 'lunge', phaseAt: s.time });
  return e;
}

test('the run seed selects a living prey reproducibly without always picking the oldest', () => {
  const targets = new Set<number>();
  for (let seed = 1; seed <= 16; seed++) {
    const a = invaded(seed), b = invaded(seed);
    const target = a.enemy!.target;
    assert.equal(target, b.enemy!.target);
    assert.ok(a.fish.some(f => f.id === target));
    targets.add(target);
  }
  assert.equal(targets.size, 2);
});

test('the Snapper winds up before committing and only bites on jaw contact', () => {
  const s = invaded(), e = contactSetup(s);
  e.phase = 'chase';
  tick(s);
  assert.equal(e.phase, 'windup');
  advance(s, invasion.windup - step);
  assert.equal(s.fish.length, 2);
  assert.equal(e.phase, 'windup');
  tick(s);
  assert.equal(e.phase, 'lunge');
  // Now put the prey behind the body. A committed lunge cannot eat it.
  const prey = s.fish.find(f => f.id === e.target)!;
  Object.assign(prey, { x: e.x - 9, y: e.y, vx: 0, vy: 0, target: { x: 200, y: 300 }, wander: 10 });
  e.heading = 0;
  const before = e.x;
  advance(s, invasion.lunge + step);
  assert.equal(e.phase, 'recoil');
  assert.ok(e.x > before);
  assert.equal(s.fish.length, 2);
  assert.equal(s.bursts.length, 0);
});

test('a lethal held shot wins the contact tie, then a full calm interval precedes the next warning', () => {
  const s = invaded(), e = contactSetup(s);
  Object.assign(e, { hp: 1, fireAt: s.time + step });
  defend(s, e);
  tick(s);
  assert.equal(s.enemy, undefined);
  assert.equal(s.fish.length, 2);
  assert.equal(s.bursts[0].kind, 'victory');
  assert.equal(s.shot?.hit, true, 'the last hit is still recorded after the Snapper leaves');
  for (const f of s.fish) f.hunger = -40;
  advance(s, invasion.calm - step);
  assert.equal(s.arrival, undefined);
  tick(s);
  assert.ok(s.arrival);
  advance(s, invasion.warning);
  assert.equal(s.enemy?.hp, 8);
});

test('missing prey causes a new chase; retreat ends the threat without a bite', () => {
  const s = invaded(), e = contactSetup(s);
  s.fish.shift();
  e.x = tank.margin;
  tick(s);
  assert.equal(e.target, s.fish[0].id);
  assert.equal(e.phase, 'chase');
  e.retreatAt = s.time + step;
  tick(s);
  assert.equal(s.enemy, undefined);
  assert.equal(s.bursts.length, 0);
  assert.equal(s.fish.length, 1);
});

test('contact resolves once and recoil delays the next chase; empty reefs require reserves', () => {
  for (const cash of [124, 125]) {
    const s = invaded(), e = contactSetup(s);
    s.credits = cash;
    tick(s);
    assert.equal(s.fish.length, 1);
    assert.equal(e.phase, 'recoil');
    assert.equal(s.bursts[0].kind, 'eaten');
    assert.equal(s.farewells.length, 0);
    advance(s, invasion.recoil - step);
    assert.equal(e.phase, 'recoil');
    assert.equal(s.fish.length, 1);
    contactSetup(s);
    tick(s);
    assert.equal(s.enemy, undefined);
    assert.equal(s.fish.length, 0);
    advance(s, 1);
    assert.equal(s.status, cash < 125 ? 'lost' : 'running');
    buy(s, 'fish');
    assert.equal(s.fish.length, cash < 125 ? 0 : 1);
  }
});

test('simultaneous starvation frees slots immediately and delays defeat only for the farewell', () => {
  const s = mature();
  s.credits = 100;
  for (const f of s.fish) f.hunger = guppy.starvation - step;
  s.fish[0].next = 0;
  tick(s);
  assert.equal(s.fish.length, 0);
  assert.equal(s.stars.length, 0);
  assert.equal(s.farewells.length, 2);
  assert.equal(s.ending, true);
  buy(s, 'fish');
  interact(s, { x: 10, y: 20 }, 30);
  assert.equal(s.credits, 100);
  advance(s, 1.9);
  assert.equal(s.status, 'running');
  advance(s, 0.2);
  assert.equal(s.status, 'lost');
});

test('losing the only adult with no food ends combat even with a surviving baby', () => {
  const s = invaded();
  s.credits = 0;
  contactSetup(s, s.fish[0]);
  tick(s);
  assert.equal(s.fish.length, 1);
  assert.equal(s.ending, true);
  assert.equal(s.enemy, undefined);
  advance(s, 1);
  assert.equal(s.status, 'lost');
});

test('Nebula Idol unlocks after one adult and shares the school limit', () => {
  const s = createAquarium(39, true);
  const entry = shop.find(item => item.id === 'idol')!;
  assert.deepEqual(s.fish.map(f => f.species), ['guppy', 'guppy']);
  assert.equal(buy(s, 'idol'), 'Raise 1 adult');
  s.raised = 1;
  assert.equal(buy(s, 'idol'), 'Nebula Idol joined!');
  assert.equal(s.credits, 200 - idol.cost);
  assert.equal(s.fish.at(-1)?.species, 'idol');
  assert.equal(offer(s, entry).reason, 'Need credits');
  s.credits = 2000;
  while (s.fish.length < guppy.max) buy(s, 'fish');
  assert.equal(buy(s, 'idol'), 'Tank full');
});

test('Nebula Idol reaches adulthood through food and drops collectible premium currency', () => {
  const s = createAquarium(9, true);
  s.raised = 1;
  buy(s, 'idol');
  const fish = s.fish.at(-1)!;
  for (const f of s.fish.slice(0, 2)) f.hunger = 0;
  s.foodTier = 1;
  fish.growth = 5;
  interact(s, fish, 22);
  tick(s);
  assert.equal(stage(fish), 2);
  assert.equal(fish.growth, 7);
  assert.equal(s.raised, 2);
  assert.equal(s.credits, 200 - idol.cost - pellet.price);
  fish.next = 0;
  tick(s);
  assert.equal(s.stars.length, 1);
  assert.equal(s.stars[0].value, idol.income);
  interact(s, s.stars[0], 22);
  assert.equal(s.collected, 44);
  assert.equal(s.credits, 200 - idol.cost - pellet.price + 44);
});

test('Idol needs food sooner and starves independently of the guppies', () => {
  const s = createAquarium(23, true);
  s.raised = 1;
  buy(s, 'idol');
  const fish = s.fish.at(-1)!;
  for (const f of s.fish) f.hunger = idol.hungry;
  assert.equal(ready(fish), true);
  assert.equal(ready(s.fish[0]), false);
  for (const f of s.fish) f.hunger = idol.starvation - step / 2;
  tick(s);
  assert.equal(s.farewells[0].fish, fish);
  assert.deepEqual(s.fish.map(f => f.species), ['guppy', 'guppy']);
});

test('a mixed reef can grow through an idol without changing starter pricing', () => {
  const s = createAquarium(101, true);
  let boughtIdol = false;
  for (let i = 0; i < 600 * 60 && s.status === 'running'; i++) {
    if (i % 30 === 0) {
      for (const drop of [...s.stars]) interact(s, drop, 30);
      const hungry = [...s.fish].reverse().find(ready);
      if (hungry && !s.food.length) interact(s, hungry, 30);
      if (!boughtIdol && s.raised > 0 && s.credits >= idol.cost + 40) {
        boughtIdol = buy(s, 'idol') === 'Nebula Idol joined!';
      }
      if (boughtIdol && s.fish.length < 4 && s.credits >= 160) buy(s, 'fish');
      if (s.credits >= 310 && s.foodTier === 0) buy(s, 'food');
      if (s.credits >= 350) buy(s, 'part');
    }
    tick(s);
  }
  assert.equal(boughtIdol, true);
  assert.equal(s.status, 'won');
  assert.ok(s.fish.some(f => f.species === 'idol' && stage(f) === 2));
});

test('food upgrades are sequential, cap at Nova, and leave already dropped pellets intact', () => {
  const s = createAquarium(23, true);
  const entry = shop.find(item => item.id === 'food')!;
  s.credits = 755;
  const far = { x: 700, y: 100 };
  interact(s, far, 0);
  assert.equal(offer(s, entry).price, 250);
  assert.equal(buy(s, 'food'), 'Galactic Pellets installed!');
  assert.equal(offer(s, entry).price, 500);
  assert.equal(offer(s, entry).reason, '');
  interact(s, far, 0);
  assert.equal(buy(s, 'food'), 'Need credits');
  s.credits += 10;
  assert.equal(buy(s, 'food'), 'Nova Pellets installed!');
  interact(s, far, 0);
  assert.equal(s.credits, 0);
  assert.equal(buy(s, 'food'), 'Max level');
  assert.equal(s.foodTier, 2);
  assert.deepEqual(s.food.map(({ tier, life, value }) => [tier, life, value]),
    [[0, 12, 1], [1, 12, 2], [2, 18, 3]]);
  assert.equal(createAquarium(23).foodTier, 0);
});
test('Nova feeding advances growth faster and extends fullness without converting older food', () => {
  const s = createAquarium(23, true);
  s.credits = 900;
  buy(s, 'food');
  const f = s.fish[0];
  const other = s.fish[1];
  other.hunger = 0;
  interact(s, f, 0);
  buy(s, 'food');
  tick(s);
  assert.equal(f.growth, 2);
  assert.equal(f.hunger, -guppy.hungry);
  f.hunger = guppy.hungry;
  interact(s, f, 0);
  tick(s);
  assert.equal(f.growth, 5);
  assert.equal(f.hunger, -2 * guppy.hungry);
  assert.equal(stage(f), 2);
  assert.equal(s.raised, 1);
});
test('Nova pellets stay collectible in the water longer without raising the pellet cap', () => {
  const s = createAquarium(21, true);
  s.foodTier = 2;
  s.fish.forEach(f => { f.hunger = -100; });
  const p = { x: 100, y: 100 };
  for (let i = 0; i < pellet.max; i++) interact(s, p, 0);
  assert.equal(interact(s, p, 0), 'Wait for a pellet to clear');
  for (let i = 0; i < 60 * (chow[0].lifetime + 1); i++) tick(s);
  assert.equal(s.food.length, pellet.max);
  for (let i = 0; i < 60 * 6; i++) tick(s);
  assert.equal(s.food.length, 0);
});

test('Space Flakes flutter in open water and fade without disappearing before expiry', () => {
  const drifting = flakeVisual(3, 200, 10);
  assert.notEqual(drifting.sway, flakeVisual(3, 200, 9.8).sway);
  assert.ok(Math.abs(drifting.sway) <= 0.9 && Math.abs(drifting.tilt) <= 24);
  assert.equal(drifting.opacity, 1);
  const settling = flakeVisual(3, tank.floor - 8, 0.8);
  const settled = flakeVisual(3, tank.floor, 0.8);
  assert.ok(Math.abs(settling.sway) <= 0.225);
  assert.equal(Math.abs(settled.sway), 0);
  assert.equal(Math.abs(settled.tilt), 0);
  assert.ok(settled.opacity > 0 && settled.opacity < 1);
  assert.equal(settled.spread, 2);
  assert.equal(flakeVisual(3, tank.floor, 0).opacity, 0);
});

function grottoInvasion() {
  const s = createAquarium(73, false, 'grotto');
  s.fish[0].growth = guppy.growth[1];
  s.fish[0].next = 100;
  s.arrival = s.time;
  tick(s);
  const enemy = s.enemy;
  assert.ok(enemy?.kind === 'thief');
  return { s, enemy };
}

test('Prism Grotto starts independently and its final lens purchase immediately freezes the clear', () => {
  const fresh = createAquarium(101, true, 'grotto');
  assert.equal(fresh.credits, aquariums.grotto.credits);
  assert.equal(fresh.foodTier, 0);
  assert.equal(offer(fresh, shop[3]).name, 'Anchor Frame');
  const finished = run(600, 1, true, 'grotto');
  assert.equal(finished.status, 'won');
  assert.equal(finished.parts, 3);
  const cleared = structuredClone(finished);
  tick(finished);
  buy(finished, 'part');
  assert.deepEqual(finished, cleared);
  assert.equal(createAquarium(101, true, 'grotto').credits, fresh.credits);
});

test('thief circles for a bounded window, pursues a new drop and lets the player bank it first', () => {
  const { s, enemy } = grottoInvasion();
  tick(s);
  assert.ok(enemy.searchUntil && enemy.searchUntil > s.time);
  assert.equal(enemy.exitAt, undefined);
  const pickup = { id: 200, x: enemy.x, y: enemy.y, value: 44, life: 5 };
  s.stars.push(pickup);
  assert.equal(canCollectDuringDefense(s, pickup, 5), true);
  interact(s, pickup, 5);
  tick(s);
  assert.equal(s.collected, 44);
  assert.equal(enemy.haul, 0);
  s.fish[0].next = step;
  tick(s);
  assert.equal(enemy.searchUntil, undefined);
  assert.equal(s.stars.length, 1);
  for (let i = 0; i < 60 * (thief.duration + thief.exit + 1); i++) tick(s);
  assert.equal(s.enemy, undefined);
  assert.equal(s.fish.length, 2);
  assert.equal(nextInvader(s), 'snapper');
  s.arrival = s.time;
  tick(s);
  assert.equal(s.enemy?.kind, 'snapper');
  assert.equal(nextInvader(s), 'thief');
});

test('thief cap protects the reserve and lethal held fire beats escape with one loot return', () => {
  const { s, enemy } = grottoInvasion();
  for (let i = 0; i < 3; i++) s.stars.push({ id: 200 + i, x: enemy.x + 30, y: enemy.y, value: 44, life: 10 });
  for (let i = 0; i < 25; i++) tick(s);
  assert.equal(enemy.haul, thief.cap);
  assert.equal(enemy.loot.length, 2);
  assert.equal(s.credits, aquariums.grotto.credits);
  assert.equal(s.stars.length, 1);
  s.status = 'paused';
  const before = structuredClone(s);
  tick(s);
  assert.deepEqual(s, before);
  s.status = 'running';
  enemy.hp = 1;
  enemy.exitAt = s.time + step;
  enemy.fireAt = s.time + step;
  defend(s, enemy);
  tick(s);
  assert.equal(s.enemy, undefined);
  assert.deepEqual(s.stars.map(d => d.id).sort(), [200, 201, 202]);
  assert.equal(s.bursts[0].kind, 'recovered');
  tick(s);
  assert.equal(s.stars.length, 3);
  for (const drop of [...s.stars]) interact(s, drop, 0.5);
  assert.equal(s.collected, 132);
});

test('thief departs with its haul only and peaceful play never warns', () => {
  const { s, enemy } = grottoInvasion();
  s.stars.push({ id: 200, x: enemy.x, y: enemy.y, value: 20, life: 10 });
  tick(s);
  assert.equal(enemy.haul, 20);
  enemy.exitAt = s.time + step;
  tick(s);
  assert.equal(s.enemy, undefined);
  assert.equal(s.stars.length, 0);
  assert.equal(s.credits, aquariums.grotto.credits);
  assert.equal(s.collected, 0);
  const quiet = createAquarium(73, true, 'grotto');
  quiet.fish[0].growth = guppy.growth[1];
  quiet.time = 500;
  tick(quiet);
  assert.equal(quiet.arrival, undefined);
  assert.equal(quiet.enemy, undefined);
});

for (const aquarium of ['reef', 'grotto'] as const) {
  test(aquarium + ': active pellet slots are optional, sequential and independent of food quality', () => {
    const s = createAquarium(42, true, aquarium);
    const capacity = shop.find(item => item.id === 'capacity')!;
    const drop = () => interact(s, { x: 400, y: 120 }, 0);
    const fill = (limit: number) => {
      assert.equal(s.pelletLimit, limit);
      const credits = s.credits, missing = limit - s.food.length;
      for (let i = 0; i < missing; i++) drop();
      assert.equal(drop(), 'Wait for a pellet to clear');
      assert.equal(s.food.length, limit);
      assert.equal(s.credits, credits - 5 * missing);
    };
    fill(3);
    const initial = structuredClone(s.food);
    const balance = s.credits;
    assert.equal(offer(s, capacity).price, 150);
    buy(s, 'capacity');
    assert.equal(s.credits, balance - 150);
    assert.deepEqual(s.food, initial);
    assert.equal(s.foodTier, 0);
    assert.equal(buy(s, 'capacity'), 'Need credits');
    s.credits = 1000;
    buy(s, 'food');
    fill(5);
    assert.deepEqual(s.food.slice(0, initial.length), initial);
    assert.equal(s.food[initial.length].value, chow[1].nutrition);
    assert.equal(s.food[initial.length].life, chow[1].lifetime);
    buy(s, 'capacity');
    assert.equal(s.credits, 440);
    assert.equal(buy(s, 'capacity'), 'Max level');
    assert.equal(s.credits, 440);
    fill(8);
    s.food[0].life = 0;
    tick(s);
    assert.equal(s.food.length, 7);
    fill(8);
    Object.assign(s.fish[0], { x: 400, y: 120, hunger: guppy.hungry });
    tick(s);
    assert.equal(s.food.length, 7);
    fill(8);
    assert.equal(createAquarium(42, true, aquarium).pelletLimit, 3);
  });
}

function stocked(count = 1) {
  const s = createAquarium(157);
  s.credits = 15000;
  for (let i = 0; i < count; i++) buy(s, 'barracuda');
  return s;
}

test('Barracuda starts full, ignores pellets, produces two crystals and gives a full warning even at contact', () => {
  const s = stocked(), hunter = s.fish[2];
  assert.equal(s.credits, 14000);
  interact(s, hunter, 10);
  tick(s);
  assert.equal(s.food.length, 1);
  advance(s, 10 - step);
  assert.deepEqual(s.stars.map(d => d.value), [100]);
  interact(s, s.stars[0], 10);
  advance(s, 10);
  interact(s, s.stars[0], 10);
  assert.equal(s.collected, 200);
  advance(s, 10 - step);
  assert.equal(hunter.hunt, undefined);
  tick(s);
  assert.equal(hunter.hunt?.prey, s.fish[1].id);
  assert.equal(s.stars.length, 0);
  for (let i = 0; i < 119; i++) {
    Object.assign(s.fish[1], { x: hunter.x, y: hunter.y });
    tick(s);
  }
  assert.equal(s.fish.length, 3);
  tick(s);
  assert.equal(s.fish.length, 2);
  assert.equal(hunter.hunger, 0);
  assert.equal(s.credits, 14245);
  assert.equal(s.raised, 0);
});

test('species price beats age, new Guppy redirects a live lunge without another windup', () => {
  const s = stocked(), hunter = s.fish[2];
  s.raised = 1;
  for (const f of s.fish.slice(0, 2)) f.growth = 5;
  buy(s, 'idol');
  Object.assign(hunter, { hunger: 30, x: 62, y: 62 });
  Object.assign(s.fish[1], { x: 730, y: 540 });
  advance(s, 2.1);
  assert.equal(hunter.hunt?.prey, 2);
  const elapsed = hunter.hunt!.elapsed;
  buy(s, 'fish');
  const fresh = s.fish.at(-1)!;
  assert.equal(hunter.hunt?.prey, fresh.id);
  assert.equal(hunter.hunt?.elapsed, elapsed);
  advance(s, 3);
  assert.ok(!s.fish.includes(fresh));
  assert.deepEqual(s.fish.map(f => f.id), [1, 2, 3, 4]);
});

test('shared capacity, competing hunters and a lone survivor with a 15 second deadline', () => {
  const s = stocked(10);
  assert.equal(buy(s, 'barracuda'), 'Tank full');
  assert.equal(buy(s, 'fish'), 'Tank full');
  s.fish = s.fish.slice(2, 4);
  const [first, second] = s.fish;
  for (const f of s.fish) Object.assign(f, { hunger: 30, x: 62, y: 62 });
  tick(s);
  assert.equal(first.hunt?.prey, second.id);
  assert.equal(second.hunt?.prey, first.id);
  advance(s, 2);
  assert.deepEqual(s.fish, [first]);
  assert.equal(s.credits, 5050);
  advance(s, 45 - step);
  assert.equal(s.fish.length, 1);
  tick(s);
  assert.equal(s.fish.length, 0);
  assert.equal(s.status, 'running');
  buy(s, 'fish');
  assert.equal(s.fish[0].species, 'guppy');
});

test('last meal, future and loose crystals all count toward recovery until they expire', () => {
  const s = stocked(), hunter = s.fish[2];
  s.fish.shift();
  hunter.hunger = 30;
  s.credits = 0;
  advance(s, 5);
  assert.deepEqual(s.fish, [hunter]);
  assert.equal(s.credits, 50);
  advance(s, 21);
  assert.equal(s.status, 'running');
  const saved = structuredClone(s);
  interact(saved, saved.stars[0], 5);
  buy(saved, 'fish');
  assert.equal(saved.status, 'running');
  assert.equal(saved.credits, 50);
  advance(s, 15);
  assert.equal(s.status, 'lost');
});

test('pause and invasion freeze a hunt and block purchases', () => {
  const s = stocked(), hunter = s.fish[2];
  hunter.hunger = 30;
  s.arrival = 0;
  tick(s);
  const elapsed = hunter.hunt!.elapsed;
  const hunger = hunter.hunger;
  assert.equal(buy(s, 'laser'), 'Defending reef');
  assert.equal(buy(s, 'barracuda'), 'Defending reef');
  advance(s, 1);
  s.status = 'paused';
  advance(s, 1);
  assert.equal(hunter.hunt?.elapsed, elapsed);
  assert.equal(hunter.hunger, hunger);
});

test('laser prices, independent upgrades, exact held rate, cap and run reset', () => {
  const quiet = createAquarium(158, true);
  quiet.credits = 5000;
  assert.equal(buy(quiet, 'laser'), 'No invasions');
  const s = createAquarium(158);
  assert.equal(buy(s, 'laser'), 'Need credits');
  s.credits = 2150;
  buy(s, 'laser');
  buy(s, 'capacity');
  assert.equal(s.credits, 1500);
  assert.equal(s.laser, 1);
  const rapid = structuredClone(s);
  rapid.arrival = 0;
  tick(rapid);
  defend(rapid, rapid.enemy!, 1000);
  advance(rapid, 1 - step);
  assert.equal(rapid.enemy!.hp, 1);
  tick(rapid);
  assert.equal(rapid.enemy, undefined);
  buy(s, 'laser');
  assert.equal(s.credits, 0);
  assert.equal(s.laser, 2);
  assert.equal(buy(s, 'laser'), 'Max level');
  assert.equal(createAquarium(158).laser, 0);
});

for (const aquarium of ['reef', 'grotto'] as const) {
  test(aquarium + ': plasma defeats invader once, including overkill and release', () => {
    const s = createAquarium(158, false, aquarium);
    s.credits = 2100;
    buy(s, 'laser');
    buy(s, 'laser');
    s.arrival = 0;
    tick(s);
    const e = s.enemy!;
    if (e.kind === 'thief') {
      e.loot.push({ id: 400, x: 0, y: 0, life: 2, value: 44 });
      e.haul = 44;
    }
    const hits = e.hp / 2;
    e.hp--;
    for (let n = 0; n < hits; n++) {
      assert.equal(s.enemy, e);
      defend(s, e);
      defend(s);
      const hp = e.hp;
      advance(s, 0.2);
      assert.equal(e.hp, hp);
    }
    assert.equal(e.hp, 0);
    assert.equal(s.enemy, undefined);
    assert.equal(s.bursts.length, 1);
    assert.equal(s.stars.length, aquarium === 'grotto' ? 1 : 0);
  });
}

test('last 100 credits can buy prey right before starvation and the rescue still gives a full warning', () => {
  const s = stocked(), hunter = s.fish[2];
  s.fish = [hunter];
  hunter.hunger = 44.9;
  hunter.next = 30;
  s.credits = 100;
  tick(s);
  assert.equal(s.status, 'running');
  buy(s, 'fish');
  advance(s, 2);
  assert.equal(s.fish.length, 2);
  advance(s, 4);
  assert.deepEqual(s.fish, [hunter]);
  assert.equal(s.credits, 50);
  assert.equal(s.status, 'running');
});

test('Barracuda launches on a straight line, then turns for a Guppy purchased mid-strike', () => {
  const s = stocked(), hunter = s.fish[2], prey = s.fish[1];
  Object.assign(hunter, { x: 100, y: 150, hunger: 30 });
  Object.assign(prey, { x: 560, y: 150, target: { x: 738, y: 150 }, wander: 4 });
  advance(s, 2);
  assert.equal(hunter.x, 100);
  tick(s);
  const heading = hunter.hunt!.heading;
  const start = { x: hunter.x, y: hunter.y, preyY: prey.y };
  Object.assign(prey, { target: { x: 680, y: 530 }, vy: 56 });
  advance(s, 0.3);
  assert.ok(prey.y - start.preyY > 10);
  assert.equal(hunter.hunt!.heading, heading);
  assert.ok(hunter.x - start.x > 110);
  assert.ok(Math.abs(hunter.y - start.y - (hunter.x - start.x) * Math.tan(heading)) < 0.01);
  buy(s, 'fish');
  const rescue = s.fish.at(-1)!;
  assert.equal(hunter.hunt!.prey, rescue.id);
  assert.ok(hunter.hunt!.elapsed > 2);
  advance(s, 3);
  assert.ok(s.fish.includes(prey));
  assert.ok(!s.fish.includes(rescue));
});
