import { validCasinoDelivery } from '../rooms/casino';
import { ranks, suits } from '../cards/deck';
import { seats, showdown, stages, type Session, type Stage } from './rules';

const sessionKey = 'galaxy-grown-casino-corrupt-holdem';
type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
const deckSize = ranks.length * suits.length;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function cards(value: unknown, length: number): value is number[] {
  return Array.isArray(value) && value.length === length &&
    value.every(card => Number.isInteger(card) && card >= 0 && card < deckSize);
}

function validSession(value: unknown): value is Session {
  if (!record(value) || !validCasinoDelivery(value.delivery) || !stages.includes(value.stage as Stage) || !cards(value.board, 5) ||
      !Array.isArray(value.hands) || value.hands.length !== seats.length ||
      !value.hands.every(hand => cards(hand, 2)) || typeof value.winner !== 'number') return false;
  const allCards = [...value.board, ...value.hands.flat()];
  if (new Set(allCards).size !== allCards.length) return false;
  return showdown({ board: value.board, hands: value.hands }).tied.includes(value.winner);
}

export function readSession(storage: TabStorage): Session | null {
  const raw = storage.getItem(sessionKey);
  if (raw === null) return null;
  const saved: unknown = JSON.parse(raw);
  if (!record(saved) || saved.version !== 1 || !validSession(saved.session)) {
    throw new Error('Invalid Hold’em session');
  }
  return saved.session;
}

export function writeSession(storage: TabStorage, session: Session | null) {
  if (session === null) storage.removeItem(sessionKey);
  else storage.setItem(sessionKey, JSON.stringify({ version: 1, session }));
}
