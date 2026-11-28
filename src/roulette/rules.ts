import type { CasinoDelivery } from '../rooms/casino';

export const minimumOpening = 10;
export const wheel = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
] as const;
const reds = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const redrawChance = 0.02;
export const outsideBets = ['red', 'black', 'odd', 'even'] as const;
export type Bet = number | typeof outsideBets[number];

export interface Spin {
  bet: Bet;
  wager: number;
  pocket: number;
}

export type Session = { startingGold: number; balance: number; lastSpin: Spin | null; delivery?: CasinoDelivery } & (
  { phase: 'ready' | 'finished' } |
  { phase: 'spinning'; pending: Spin; cashOut: boolean }
);

export function isPocket(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < wheel.length;
}

export function isBet(value: unknown): value is Bet {
  return isPocket(value) || outsideBets.some(bet => bet === value);
}

export function pocketColor(pocket: number) {
  return pocket === 0 ? 'green' : reds.has(pocket) ? 'red' : 'black';
}

export function betWins(bet: Bet, pocket: number) {
  if (typeof bet === 'number') return bet === pocket;
  if (pocket === 0) return false;
  if (bet === 'red' || bet === 'black') return bet === pocketColor(pocket);
  return pocket % 2 === (bet === 'odd' ? 1 : 0);
}

export function spinPayout({ bet, pocket, wager }: Spin) {
  return betWins(bet, pocket) ? wager * (typeof bet === 'number' ? 36 : 2) : 0;
}

export function drawPocket(bet: Bet, random = Math.random, chance = redrawChance) {
  const first = Math.floor(random() * wheel.length);
  return chance > 0 && betWins(bet, first) && random() < chance
    ? Math.floor(random() * wheel.length) : first;
}

export function openSession(startingGold: number, delivery?: CasinoDelivery): Session | null {
  if (!Number.isSafeInteger(startingGold) || startingGold < minimumOpening) return null;
  return { phase: 'ready', startingGold, balance: startingGold, lastSpin: null, ...(delivery && { delivery }) };
}

export function affordableWager(balance: number, bet: Bet) {
  const maxProfit = typeof bet === 'number' ? 35 : 1;
  return Math.min(balance, Math.floor((Number.MAX_SAFE_INTEGER - balance) / maxProfit));
}

export function beginSpin(session: Session, bet: Bet, wager: number, random = Math.random): Session {
  if (session.phase !== 'ready' || !isBet(bet) || !Number.isSafeInteger(wager) ||
      wager < 1 || wager > affordableWager(session.balance, bet)) return session;

  return {
    ...session, phase: 'spinning', balance: session.balance - wager, cashOut: false,
    pending: { bet, wager, pocket: drawPocket(bet, random) },
  };
}

export function requestCashOut(session: Session): Session {
  if (session.phase === 'finished') return session;
  if (session.phase === 'spinning') return session.cashOut ? session : { ...session, cashOut: true };
  return { ...session, phase: 'finished' };
}

export function settleSpin(session: Session): Session {
  if (session.phase !== 'spinning') return session;
  const { startingGold, balance, delivery, pending, cashOut } = session;
  const final = balance + spinPayout(pending);
  return {
    startingGold, balance: final, lastSpin: pending,
    phase: cashOut || final === 0 ? 'finished' : 'ready', ...(delivery && { delivery }),
  };
}

const numbers = new Intl.NumberFormat('en-US');

export function gold(amount: number, signed = false) {
  return `${signed && amount > 0 ? '+' : ''}${numbers.format(amount)} gp`;
}

export function settlementReport(session: Session) {
  return [
    'Casino Corrupt — Roulette',
    `Starting gold: ${gold(session.startingGold)}`,
    `Final gold: ${gold(session.balance)}`,
    `Net: ${gold(session.balance - session.startingGold, true)}`,
  ].join('\n');
}
