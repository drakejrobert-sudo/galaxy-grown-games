import type { CasinoDelivery } from '../rooms/casino';
import { ranks, shuffleDeck, suits } from '../cards/deck';

export const buyIn = 10_000;
export const seats = ['You', 'The Aristocrat', 'Corrupt Cory', 'The Casino Regular'] as const;
export const pot = buyIn * seats.length;
export const stages = ['preflop', 'flop', 'turn', 'river', 'showdown'] as const;
export type Stage = typeof stages[number];
export const boardCount: Record<Stage, number> = { preflop: 0, flop: 3, turn: 4, river: 5, showdown: 5 };

const handNames = [
  'High Card', 'One Pair', 'Two Pair', 'Three of a Kind', 'Straight',
  'Flush', 'Full House', 'Four of a Kind', 'Straight Flush',
];
const playerSeat = 0;
const houseRedrawChance = 0.08;

export interface Deal {
  hands: number[][];
  board: number[];
}
export interface Session extends Deal {
  stage: Stage;
  winner: number;
  delivery?: CasinoDelivery;
}

function straightHigh(values: readonly number[]) {
  let run = 1;
  for (let index = 1; index < values.length; index++) {
    run = values[index] === values[index - 1] - 1 ? run + 1 : 1;
    if (run === 5) return values[index - 4];
  }
  return values[0] === 14 && [2, 3, 4, 5].every(rank => values.includes(rank)) ? 5 : 0;
}

function score(category: number, ...values: number[]) {
  let result = category;
  for (let i = 0; i < 5; i++) result = result * 15 + (values[i] ?? 0);
  return result;
}

export function handScore(cards: readonly number[]) {
  const counts = new Array<number>(15).fill(0);
  const suitRanks: number[][] = suits.map(() => []);
  for (const card of cards) {
    const index = card % ranks.length;
    const rank = index === 0 ? 14 : index + 1;
    counts[rank]++;
    suitRanks[Math.floor(card / ranks.length)].push(rank);
  }

  const values: number[] = [];
  for (let rank = 14; rank >= 2; rank--) if (counts[rank]) values.push(rank);
  const flush = suitRanks.find(group => group.length >= 5)?.sort((a, b) => b - a);
  const flushStraight = flush ? straightHigh(flush) : 0;
  if (flushStraight) return score(8, flushStraight);

  const quads = values.find(rank => counts[rank] === 4);
  if (quads) return score(7, quads, values.find(rank => rank !== quads)!);

  const trips = values.find(rank => counts[rank] === 3);
  const pairs = values.filter(rank => counts[rank] >= 2 && rank !== trips);
  if (trips && pairs.length) return score(6, trips, pairs[0]);
  if (flush) return score(5, ...flush);

  const straight = straightHigh(values);
  if (straight) return score(4, straight);
  if (trips) return score(3, trips, ...values.filter(rank => rank !== trips).slice(0, 2));
  if (pairs.length >= 2) {
    const [high, low] = pairs;
    return score(2, high, low, values.find(rank => rank !== high && rank !== low)!);
  }
  if (pairs.length) return score(1, pairs[0], ...values.filter(rank => rank !== pairs[0]).slice(0, 3));
  return score(0, ...values);
}

export function handName(hand: number) {
  return handNames[Math.floor(hand / 15 ** 5)];
}

export function dealCards(deck: readonly number[]): Deal {
  return {
    hands: seats.map((_, index) => [deck[index], deck[index + seats.length]]),
    board: [deck[9], deck[10], deck[11], deck[13], deck[15]],
  };
}

export function showdown({ hands, board }: Deal) {
  const scores = hands.map(hand => handScore([...hand, ...board]));
  const best = Math.max(...scores);
  return { scores, tied: scores.flatMap((value, seat) => value === best ? [seat] : []) };
}

export function openSession(random = Math.random, redrawChance = houseRedrawChance): Session {
  let deal = dealCards(shuffleDeck(random));
  let { tied } = showdown(deal);
  if (tied.length === 1 && tied[0] === playerSeat && redrawChance > 0 && random() < redrawChance) {
    deal = dealCards(shuffleDeck(random));
    ({ tied } = showdown(deal));
  }
  const winner = tied.length === 1 ? tied[0] : tied[Math.floor(random() * tied.length)];
  return { ...deal, winner, stage: 'preflop' };
}

export function revealNext(session: Session): Session {
  if (session.stage === 'showdown') return session;
  return { ...session, stage: stages[stages.indexOf(session.stage) + 1] };
}

const numberFormat = new Intl.NumberFormat('en-US');

export function gold(amount: number) {
  return `${numberFormat.format(amount / 10)} pp (${numberFormat.format(amount)} gp)`;
}

export function payout(session: Session) {
  return session.winner === playerSeat ? pot : 0;
}

export function settlementReport(session: Session) {
  const received = payout(session);
  const net = received - buyIn;
  return [
    'Casino Corrupt — High-Stakes Texas Hold’em',
    `Winner: ${session.winner === playerSeat ? 'Player' : seats[session.winner]}`,
    `Buy-in: ${gold(buyIn)}`,
    `Player payout: ${gold(received)}`,
    `Player net: ${net > 0 ? '+' : '−'}${gold(Math.abs(net))}`,
  ].join('\n');
}
