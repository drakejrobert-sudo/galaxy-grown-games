import { buyIn, pot, seats } from '../holdem/rules';
import { roomIdPattern } from './types';

export const casinoGames = {
  'casino-coolio': 'Casino Coolio · Slot Machine',
  'casino-corrupt-blackjack': 'Casino Corrupt · Blackjack',
  'casino-corrupt-holdem': 'Casino Corrupt · High-Stakes Texas Hold’em',
  'casino-corrupt-roulette': 'Casino Corrupt · Roulette',
} as const;
export type CasinoGame = keyof typeof casinoGames;

export interface CasinoAssignment {
  roomId: string;
  seatId: string;
}

export interface CasinoDelivery extends CasinoAssignment {
  sessionId: string;
  sent?: boolean;
}

export interface CasinoSettlement {
  sessionId: string;
  game: CasinoGame;
  startingGold: number;
  finalGold: number;
  winner?: number;
}

export interface CasinoReport extends CasinoSettlement {
  player: string;
  roomCode: string;
  submittedAt: number;
}

export const casinoReportPath = '/casino-reports';

function roomId(value: unknown): value is string {
  return typeof value === 'string' && roomIdPattern.test(value);
}

export function validCasinoDelivery(value: unknown): value is CasinoDelivery | undefined {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object') return false;
  const delivery = value as Record<string, unknown>;
  return [delivery.roomId, delivery.seatId, delivery.sessionId].every(roomId) &&
    (delivery.sent === undefined || typeof delivery.sent === 'boolean');
}

export function casinoAssignment(search: string): CasinoAssignment | null {
  const params = new URLSearchParams(search);
  const room = params.get('room');
  const seat = params.get('seat');
  return roomId(room) && roomId(seat) ? { roomId: room, seatId: seat } : null;
}

export function casinoRoomPath({ roomId, seatId }: CasinoAssignment): string {
  return `/${roomId}/seats/${seatId}${casinoReportPath}`;
}

export function readCasinoSettlement(fields: Record<string, unknown> | null): CasinoSettlement | null {
  if (!fields) return null;
  const { sessionId, game, startingGold, finalGold, winner } = fields;
  if (!roomId(sessionId) || typeof game !== 'string' || !Object.hasOwn(casinoGames, game) ||
      typeof startingGold !== 'number' || !Number.isSafeInteger(startingGold) ||
      typeof finalGold !== 'number' || finalGold < 0 || !Number.isSafeInteger(Math.floor(finalGold))) return null;

  if (game === 'casino-corrupt-holdem') {
    if (startingGold !== buyIn || typeof winner !== 'number' || !Number.isInteger(winner) ||
        winner < 0 || winner >= seats.length || finalGold !== (winner === 0 ? pot : 0)) return null;
    return { sessionId, game, startingGold, finalGold, winner };
  }

  const blackjack = game === 'casino-corrupt-blackjack';
  const minimum = game === 'casino-coolio' ? 5 : 10;
  if (startingGold < minimum || winner !== undefined ||
      (blackjack ? !Number.isSafeInteger(finalGold * 2) || !Number.isSafeInteger(startingGold * 2)
        : !Number.isSafeInteger(finalGold))) return null;
  return { sessionId, game: game as CasinoGame, startingGold, finalGold };
}

export function casinoWinnerName(winner: number, player: string): string {
  return winner === 0 ? player : seats[winner];
}
