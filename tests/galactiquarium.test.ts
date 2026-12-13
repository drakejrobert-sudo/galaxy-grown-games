import test from 'node:test';
import assert from 'node:assert/strict';
import { buy, clock, createAquarium, defend, interact, ready, stage, step, tick } from '../src/galactiquarium/rules.ts';
import { guppy, invasion, tank } from '../src/galactiquarium/definitions.ts';

function run(seconds: number, collectEvery = 1, expand = true) {
  const s = createAquarium(101, true);
  for (let i = 0; i < seconds * 60 && s.status === 'running'; i++) {
    if (i % 30 === 0) {
      if (i % (collectEvery * 60) === 0) for (const d of [...s.stars]) interact(s, d, 30);
      const f = s.fish.find(ready);
      if (f && !s.food.length) interact(s, f, 30);
      if (expand && s.fish.length < 4 && s.credits >= 150) buy(s, 'fish');
      if (s.credits >= 300 && !s.enhanced) buy(s, 'food');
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
  assert.equal(s.enhanced, false);
  s.credits = 2000;
  buy(s, 'part');
  buy(s, 'food');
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
  assert.ok(a.enhanced && a.raised >= 4);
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
  assert.equal(s.food.length, 5);
  assert.equal(s.credits, 170);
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
function mature(peaceful = false) {
  const s = createAquarium(17, peaceful);
  s.time = invasion.calm - 1;
  s.fish[0].growth = 5;
  s.raised = 1;
  return s;
}
function invaded() {
  const s = mature();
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
  s.food.push({ id: 21, x: e.x, y: e.y, life: 1, value: 1 });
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

test('a lethal held shot wins the bite tie, then a full calm interval precedes the next warning', () => {
  const s = invaded(), e = s.enemy!;
  const prey = s.fish[0];
  Object.assign(e, { hp: 1, x: prey.x, y: prey.y, biteAt: s.time + step, fireAt: s.time + step });
  defend(s, e);
  tick(s);
  assert.equal(s.enemy, undefined);
  assert.equal(s.fish.length, 2);
  assert.equal(s.bursts[0].kind, 'victory');
  assert.equal(s.shot?.hit, true, 'the last hit is still recorded after the Snapper leaves');
  for (const f of s.fish) f.hunger = -40;
  advance(s, 90 - step);
  assert.equal(s.arrival, undefined);
  tick(s);
  assert.ok(s.arrival);
  advance(s, 5);
  assert.equal(s.enemy?.hp, 8);
});

test('missing prey resets the countdown and retreat restores the tank without a bite', () => {
  const s = invaded(), e = s.enemy!;
  s.fish.shift();
  e.biteAt = s.time;
  tick(s);
  assert.equal(e.target, s.fish[0].id);
  assert.equal(e.biteAt, s.time + 5);
  e.retreatAt = s.time + step;
  tick(s);
  assert.equal(s.enemy, undefined);
  assert.equal(s.bursts.length, 0);
  assert.equal(s.fish.length, 1);
});

test('unopposed bites are spaced, resolve once and leave an empty reef recoverable only with funds', () => {
  for (const cash of [124, 125]) {
    const s = invaded();
    s.credits = cash;
    advance(s, 6 - step);
    assert.equal(s.fish.length, 2);
    advance(s, 0.5);
    assert.equal(s.fish.length, 1);
    assert.equal(s.bursts[0].kind, 'eaten');
    assert.equal(s.farewells.length, 0);
    advance(s, 4);
    assert.equal(s.fish.length, 1);
    advance(s, 2);
    assert.equal(s.enemy, undefined);
    assert.equal(s.fish.length, 0);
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
  advance(s, 6.25);
  assert.equal(s.fish.length, 1);
  assert.equal(s.ending, true);
  assert.equal(s.enemy, undefined);
  advance(s, 1);
  assert.equal(s.status, 'lost');
});
