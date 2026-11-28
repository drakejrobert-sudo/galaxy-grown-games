import { validCasinoDelivery } from '../rooms/casino';
import { affordableWager, isBet, isPocket, minimumOpening, type Session, type Spin } from './rules';

const sessionKey = 'galaxy-grown-casino-corrupt-roulette';
type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function spin(value: unknown): value is Spin {
  return record(value) && isBet(value.bet) && isPocket(value.pocket) &&
    typeof value.wager === 'number' && Number.isSafeInteger(value.wager) && value.wager > 0;
}

function validSession(value: unknown): value is Session {
  if (!record(value) || !validCasinoDelivery(value.delivery) ||
      typeof value.startingGold !== 'number' || !Number.isSafeInteger(value.startingGold) || value.startingGold < minimumOpening ||
      typeof value.balance !== 'number' || !Number.isSafeInteger(value.balance) || value.balance < 0 ||
      (value.lastSpin !== null && !spin(value.lastSpin))) return false;
  if (value.phase === 'ready') return value.balance > 0;
  if (value.phase === 'finished') return true;
  if (value.phase !== 'spinning' || typeof value.cashOut !== 'boolean' || !spin(value.pending)) return false;
  const { wager, bet } = value.pending;
  const before = value.balance + wager;
  return Number.isSafeInteger(before) && wager <= affordableWager(before, bet);
}

export function readSession(storage: TabStorage): Session | null {
  const raw = storage.getItem(sessionKey);
  if (raw === null) return null;
  const saved: unknown = JSON.parse(raw);
  if (!record(saved) || saved.version !== 1 || !validSession(saved.session)) throw new Error('Invalid roulette session');
  return saved.session;
}

export function writeSession(storage: TabStorage, session: Session | null) {
  if (session === null) storage.removeItem(sessionKey);
  else storage.setItem(sessionKey, JSON.stringify({ version: 1, session }));
}
