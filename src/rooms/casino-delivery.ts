import { isSitesBuild } from '../site-navigation';
import { casinoAssignment, casinoRoomPath, type CasinoDelivery, type CasinoGame, type CasinoSettlement } from './casino';
import { roomRequest } from './client';

type Deliverable = { delivery?: CasinoDelivery };
type Amounts = Omit<CasinoSettlement, 'game' | 'sessionId'>;

export function connectCasinoDelivery<Session extends Deliverable>(
  game: CasinoGame,
  button: HTMLButtonElement,
  status: HTMLElement,
  help: HTMLElement,
  finished: () => Session | null,
  amounts: (session: Session) => Amounts,
  persist: (session: Session) => void,
  renderGame: () => void,
) {
  const assignment = isSitesBuild ? casinoAssignment(window.location.search) : null;
  let sending = false;
  let blocked = false;

  function render(disabled: boolean) {
    blocked = disabled;
    const session = finished();
    const delivery = session?.delivery;
    const canSend = Boolean(delivery && assignment &&
      assignment.roomId === delivery.roomId && assignment.seatId === delivery.seatId);
    button.hidden = !canSend;
    help.hidden = !isSitesBuild || !session || canSend;
    button.disabled = blocked || sending || Boolean(delivery?.sent);
    button.textContent = delivery?.sent ? 'Sent to DM' : 'Send to DM';
    if (!session) status.textContent = '';
  }

  button.addEventListener('click', async () => {
    const session = finished();
    const delivery = session?.delivery;
    if (!session || !delivery || button.hidden || blocked || button.disabled) return;
    sending = true;
    status.textContent = 'Sending report…';
    renderGame();
    try {
      await roomRequest<CasinoSettlement>(casinoRoomPath(delivery), 'POST', {
        sessionId: delivery.sessionId, game, ...amounts(session),
      } satisfies CasinoSettlement);
      persist({ ...session, delivery: { ...delivery, sent: true } });
      status.textContent = 'Report sent to your DM for settlement.';
    } catch (cause) {
      status.textContent = cause instanceof Error ? cause.message : 'Could not send. Try again or copy the report.';
    } finally {
      sending = false;
      renderGame();
    }
  });

  return {
    render,
    start: (): CasinoDelivery | undefined => assignment ? { ...assignment, sessionId: crypto.randomUUID() } : undefined,
    get sending() { return sending; },
  };
}
