import assert from 'node:assert/strict';
import test from 'node:test';
import { affordableWager, beginSpin, betWins, drawPocket, openSession, outsideBets, pocketColor, requestCashOut,
  settlementReport, settleSpin, spinPayout, wheel, type Bet } from '../src/roulette/rules';
import { readSession, writeSession } from '../src/roulette/session';

test('the single-zero wheel has 18 red and 18 black pockets, and pays standard returns', () => {
  assert.equal(wheel.length, 37);
  assert.equal(new Set(wheel).size, 37);
  for (const bet of outsideBets) {
    assert.equal(wheel.filter(pocket => betWins(bet, pocket)).length, 18);
    assert.equal(spinPayout({ bet, pocket: 0, wager: 3 }), 0);
  }
  assert.equal(pocketColor(0), 'green');
  assert.equal(pocketColor(32), 'red');
  assert.equal(pocketColor(15), 'black');
  assert.equal(spinPayout({ bet: 0, pocket: 0, wager: 3 }), 108);
  assert.equal(spinPayout({ bet: 'even', pocket: 2, wager: 3 }), 6);
});

test('roulette validates opening gold and takes an affordable wager once', () => {
  for (const start of [0, 9, 10.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) assert.equal(openSession(start), null);
  const ready = openSession(10)!;
  assert.equal(affordableWager(10, 0), 10);
  assert.equal(affordableWager(Number.MAX_SAFE_INTEGER - 1, 0), 0);
  for (const stake of [0, -1, 10.5, 11, NaN, Infinity]) assert.equal(beginSpin(ready, 0, stake), ready);
  const rolling = beginSpin(ready, 0, 10, () => 0.5);
  assert.equal(rolling.phase, 'spinning');
  assert.equal(rolling.balance, 0);
  assert.equal(beginSpin(rolling, 0, 1), rolling);
});

test('a persisted in-progress cash-out resolves once and retains its Room delivery', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  const delivery = { roomId: crypto.randomUUID(), seatId: crypto.randomUUID(), sessionId: crypto.randomUUID() };
  const rolling = beginSpin(openSession(10, delivery)!, 0, 2, randoms([0, 0.9]));
  const pending = requestCashOut(rolling);
  assert.equal(requestCashOut(pending), pending);
  writeSession(storage, pending);
  assert.deepEqual(readSession(storage), pending);
  const settled = settleSpin(readSession(storage)!);
  assert.equal(settled.phase, 'finished');
  assert.equal(settled.balance, 80);
  assert.equal(settleSpin(settled), settled);
  assert.deepEqual(settled.delivery, delivery);
  assert.match(settlementReport(settled), /Final gold: 80 gp\nNet: \+70 gp/);
  const zero = settleSpin(beginSpin(openSession(10)!, 'red', 10, randoms([0])));
  assert.equal(zero.phase, 'finished');
  assert.match(settlementReport(zero), /Final gold: 0 gp\nNet: -10 gp/);
  writeSession(storage, settled);
  assert.deepEqual(readSession(storage), settled);
  writeSession(storage, null);
  assert.equal(readSession(storage), null);
});

function randoms(values: number[]) {
  let index = 0;
  return () => {
    assert.ok(index < values.length);
    return values[index++];
  };
}

test('the provisional redraw runs only once and every bet retains a real chance to win', () => {
  assert.equal(drawPocket(0, randoms([0, 0, 0.5])), 18);
  assert.equal(drawPocket(0, randoms([0, 0, 0])), 0);
  assert.equal(drawPocket(0, randoms([0.5])), 18);
  assert.equal(drawPocket(0, randoms([0, 0.5])), 0);
  const winChance = (bet: Bet) => wheel.filter(pocket => betWins(bet, pocket)).length / wheel.length;
  for (const bet of [...wheel, ...outsideBets]) {
    const chance = winChance(bet);
    const multiplier = typeof bet === 'number' ? 36 : 2;
    const fairEdge = 1 - chance * multiplier;
    const adjusted = 1 - chance * (1 - .02 * (1 - chance)) * multiplier;
    assert.ok(Math.abs(fairEdge - 1 / 37) < 1e-10);
    assert.ok(adjusted - fairEdge > 0.009 && adjusted - fairEdge < 0.020);
  }
});
