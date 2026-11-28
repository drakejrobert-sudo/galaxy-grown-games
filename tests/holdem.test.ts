import assert from 'node:assert/strict';
import test from 'node:test';
import { ranks } from '../src/cards/deck';
import { boardCount, buyIn, dealCards, handName, handScore, openSession, payout, pot, revealNext, seats,
  settlementReport, showdown, stages, type Session } from '../src/holdem/rules';
import { readSession, writeSession } from '../src/holdem/session';

const orderedDeck = Array.from({ length: 52 }, (_, card) => card);
const suitIndex = 'shcd';

function cards(text: string) {
  return text.split(' ').map(card => suitIndex.indexOf(card.at(-1)!) * ranks.length +
    ranks.findIndex(rank => rank === card.slice(0, -1)));
}

function prefixDeck(prefix: number[]) {
  assert.equal(new Set(prefix).size, prefix.length);
  return [...prefix, ...orderedDeck.filter(card => !prefix.includes(card))];
}

function shuffleInputs(deck: number[]) {
  const work = [...orderedDeck];
  const inputs: number[] = [];
  for (let index = 51; index > 0; index--) {
    const swap = work.indexOf(deck[index]);
    inputs.push((swap + 0.5) / (index + 1));
    [work[index], work[swap]] = [work[swap], work[index]];
  }
  assert.deepEqual(work, deck);
  return inputs;
}

function randomInputs(inputs: number[]) {
  let index = 0;
  return () => {
    assert.ok(index < inputs.length, 'asked for an unplanned random draw');
    return inputs[index++];
  };
}

const boardTie = prefixDeck(cards('2s 3s 4s 5s 6s 7s 8s 9s Jh Ad Kd Qd Qh Jd Kh 10d'));
const playerWin = prefixDeck(cards('As 2s 3s 4s Ks 6s 7s 8s 9s Qs Js 10s Ah 3d Ac 4h'));

test('deals two cards around four seats, skipping the three burn cards', () => {
  const deal = dealCards(orderedDeck);
  assert.deepEqual(deal.hands, [[0, 4], [1, 5], [2, 6], [3, 7]]);
  assert.deepEqual(deal.board, [9, 10, 11, 13, 15]);
});

test('ranks all nine categories and compares only kickers in the best five', () => {
  const samples = [
    ['High Card', 'As Jh 9d 6s 4c 3h 2d'],
    ['One Pair', 'As Ah 9d 6s 4c 3h 2d'],
    ['Two Pair', 'As Ah 9d 9s 4c 3h 2d'],
    ['Three of a Kind', 'As Ah Ad 9s 4c 3h 2d'],
    ['Straight', 'As 2h 3d 4s 5c Jh Kd'],
    ['Flush', 'As Js 9s 7s 4s 3h 2d'],
    ['Full House', 'As Ah Ad 9s 9c 9h 2d'],
    ['Four of a Kind', 'As Ah Ad Ac 9s 3h 2d'],
    ['Straight Flush', 'As 2s 3s 4s 5s Jh Kd'],
  ];
  const results = samples.map(([name, text]) => {
    const value = handScore(cards(text));
    assert.equal(handName(value), name);
    return value;
  });
  assert.deepEqual(results, [...results].sort((a, b) => a - b));
  const evaluate = (text: string) => handScore(cards(text));
  assert.equal(evaluate('As Ah Ad Kh Qh 9c 2d'), evaluate('As Ah Ad Kh Qh 8c 6d'));
  assert.equal(evaluate('As Ah Ks Qd Jh 9s 2h'), evaluate('As Ah Ks Qd Jh 8s 4h'));
  assert.ok(evaluate('As Ah Ks Qd Jh 9s 2h') > evaluate('As Ah Ks Qd 10h 9s 2h'));
  assert.ok(evaluate('6s 2h 3d 4s 5c Jh Kd') > results[4]);
  assert.ok(evaluate('As Ah Ad 9s 9c 9h 2d') > evaluate('9s 9c 9h Ks Kh Kc 2d'));
  assert.equal(evaluate('As Ah Kd Kh 9s 9c 2d'), evaluate('As Ah Kd Kh 9s 8c 7d'));
});

test('a board-only royal flush uses one fair draw among all tied seats', () => {
  const tied = showdown(dealCards(boardTie));
  assert.deepEqual(tied.tied, [0, 1, 2, 3]);
  for (let seat = 0; seat < seats.length; seat++) {
    const result = openSession(randomInputs([...shuffleInputs(boardTie), (seat + 0.25) / seats.length]));
    assert.equal(result.winner, seat);
  }
});

test('provisional house adjustment replaces a sole player win once before reveal', () => {
  const initial = shuffleInputs(playerWin);
  assert.deepEqual(showdown(dealCards(playerWin)).tied, [0]);
  assert.equal(openSession(randomInputs(initial), 0).winner, 0);
  assert.equal(openSession(randomInputs([...initial, .9])).winner, 0);
  const replaced = openSession(randomInputs([...initial, .01, ...shuffleInputs(boardTie), .62]));
  assert.deepEqual(replaced.board, dealCards(boardTie).board);
  assert.equal(replaced.winner, 2);
  const oneRedraw = openSession(randomInputs([...initial, .01, ...initial]));
  assert.equal(oneRedraw.winner, 0);
});

test('each reveal and its exact payout survive restore; settled actions are idempotent', () => {
  const saved = new Map<string, string>();
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => { saved.set(key, value); },
    removeItem: (key: string) => { saved.delete(key); },
  };
  let session = openSession(randomInputs(shuffleInputs(playerWin)), 0);
  assert.equal(pot, 40_000);
  assert.equal(buyIn, 10_000);
  for (const [index, stage] of stages.entries()) {
    assert.equal(session.stage, stage);
    assert.equal(boardCount[stage], [0, 3, 4, 5, 5][index]);
    writeSession(storage, session);
    const restored = readSession(storage)!;
    assert.deepEqual(restored, session);
    session = revealNext(restored);
  }
  assert.equal(revealNext(session), session);
  assert.equal(payout(session), 40_000);
  assert.match(settlementReport(session), /Player payout: 4,000 pp \(40,000 gp\)\nPlayer net: \+3,000 pp \(30,000 gp\)/);

  const loss: Session = { ...dealCards(boardTie), stage: 'showdown', winner: 2 };
  assert.equal(payout(loss), 0);
  assert.match(settlementReport(loss), /Winner: Corrupt Cory\n.*\nPlayer payout: 0 pp \(0 gp\)\nPlayer net: −1,000 pp \(10,000 gp\)/);
  writeSession(storage, loss);
  assert.deepEqual(readSession(storage), loss);
  writeSession(storage, { ...loss, board: [...loss.board.slice(0, 4), loss.hands[0][0]] });
  assert.throws(() => readSession(storage), /Invalid Hold’em session/);
  writeSession(storage, { ...session, winner: 2 });
  assert.throws(() => readSession(storage), /Invalid Hold’em session/);
  writeSession(storage, null);
  assert.equal(readSession(storage), null);
});
