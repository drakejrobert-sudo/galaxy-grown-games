import { connectCasinoDelivery } from '../rooms/casino-delivery';
import { cardRank, cardSuit } from '../cards/deck';
import { surfaceNavigation } from '../site-navigation';
import '../style.css';
import './holdem.css';
import { boardCount, buyIn, gold, handName, openSession, payout, pot, revealNext, seats, settlementReport, showdown, type Session } from './rules';
import { readSession, writeSession } from './session';

document.title = 'High-Stakes Texas Hold’em · Galaxy Grown';
document.querySelector('#app')!.innerHTML = `
<header><a href="./" class="brand">✦ <span>GALAXY GROWN</span></a></header>
${surfaceNavigation('Casino Corrupt')}
<main class="holdem">
  <h1>Casino Corrupt <span>High-Stakes Texas Hold’em</span></h1>
  <section class="holdem-table" aria-label="High-stakes poker table">
    <div class="holdem-scene">
      <img src="${import.meta.env.BASE_URL}art/casino-corrupt-holdem.webp" width="1280" height="720"
        alt="Corrupt Cory sits between two high rollers, with the brass robot dealer behind them." decoding="async">
    </div>
    <div class="holdem-felt">
      <div class="holdem-opponents">
        ${seats.slice(1).map((name, i) => `
          <section class="holdem-seat" id="holdem-seat-${i + 1}" aria-labelledby="holdem-name-${i + 1}">
            <h2 id="holdem-name-${i + 1}">${name}</h2>
            <ul class="holdem-cards" aria-label="${name}’s cards"></ul>
            <p class="holdem-rank"></p>
          </section>`).join('')}
      </div>
      <section id="holdem-opening" class="holdem-panel" aria-labelledby="holdem-buy-in" hidden>
        <h2 id="holdem-buy-in">Buy-in · ${gold(buyIn)}</h2>
        <p>Four seats. One all-in hand. The winner takes the ${gold(pot)} pot.</p>
        <button type="button" id="holdem-deal" class="holdem-primary">Confirm buy-in and deal</button>
      </section>
      <div id="holdem-playing" hidden>
        <section class="holdem-board" aria-labelledby="holdem-board-heading">
          <h2 id="holdem-board-heading">Community cards</h2>
          <ul id="holdem-board" class="holdem-cards" aria-label="Community cards"></ul>
        </section>
        <section id="holdem-seat-0" class="holdem-seat holdem-player" aria-labelledby="holdem-your-hand">
          <h2 id="holdem-your-hand">Your hand</h2>
          <ul class="holdem-cards" aria-label="Your cards"></ul>
          <p class="holdem-rank"></p>
        </section>
        <p id="holdem-pot" class="holdem-pot">Pot · ${gold(pot)}</p>
        <p id="holdem-status" role="status"></p>
        <button type="button" id="holdem-reveal" class="holdem-primary"></button>
      </div>
      <section id="holdem-settlement" class="holdem-panel" aria-labelledby="holdem-result" hidden>
        <h2 id="holdem-result" tabindex="-1">GM settlement</h2>
        <p id="holdem-winner"></p>
        <p id="holdem-tie"></p>
        <dl class="holdem-totals">
          <div><dt>Your buy-in</dt><dd>${gold(buyIn)}</dd></div>
          <div><dt>Your payout</dt><dd id="holdem-payout"></dd></div>
          <div><dt>Your net</dt><dd id="holdem-net"></dd></div>
        </dl>
        <div class="holdem-actions">
          <button type="button" id="holdem-copy" class="holdem-primary">Copy report</button>
          <button type="button" id="holdem-send" class="holdem-primary" hidden>Send to DM</button>
          <button type="button" id="holdem-new">New session</button>
        </div>
        <p id="holdem-copy-status" role="status"></p>
        <p id="holdem-send-status" role="status"></p>
        <p id="holdem-send-help" hidden>Open this game from your seat in Rooms before starting a new session to send its report.</p>
        <label for="holdem-report" id="holdem-report-label" hidden>Settlement report</label>
        <textarea id="holdem-report" rows="5" readonly hidden></textarea>
      </section>
      <div id="holdem-storage-error" class="holdem-panel" hidden>
        <p id="holdem-error-message" role="alert"></p>
        <div class="holdem-actions">
          <button type="button" id="holdem-retry">Retry</button>
          <button type="button" id="holdem-discard" hidden>Discard unreadable session</button>
        </div>
      </div>
    </div>
  </section>
</main>`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(`holdem-${id}`) as T;
}

const opening = element('opening');
const playing = element('playing');
const settlement = element('settlement');
const dealButton = element<HTMLButtonElement>('deal');
const revealButton = element<HTMLButtonElement>('reveal');
const retryButton = element<HTMLButtonElement>('retry');
const discardButton = element<HTMLButtonElement>('discard');
const newButton = element<HTMLButtonElement>('new');
const report = element<HTMLTextAreaElement>('report');
const seatElements = seats.map((_, index) => element(`seat-${index}`));
const sceneImage = document.querySelector<HTMLImageElement>('.holdem-scene img')!;
sceneImage.addEventListener('error', () => { sceneImage.hidden = true; });

let session: Session | null = null;
let retry: (() => void) | null = null;
let unreadable = false;
const delivery = connectCasinoDelivery('casino-corrupt-holdem', element('send'), element('send-status'), element('send-help'),
  () => session?.stage === 'showdown' ? session : null,
  finished => ({ startingGold: buyIn, finalGold: payout(finished), winner: finished.winner }),
  commit, render);
const stageLabel = {
  preflop: ['Hole cards dealt.', 'Reveal flop'],
  flop: ['Flop revealed.', 'Reveal turn'],
  turn: ['Turn revealed.', 'Reveal river'],
  river: ['River revealed.', 'Showdown'],
  showdown: ['', ''],
};
const suitNames = { '♠': 'spades', '♥': 'hearts', '♣': 'clubs', '♦': 'diamonds' };

function renderCards(list: HTMLElement, visible: readonly number[], faceDown = 0) {
  const cards = visible.map(card => {
    const item = document.createElement('li');
    const rank = cardRank(card);
    const suit = cardSuit(card);
    item.textContent = `${rank}${suit}`;
    item.setAttribute('aria-label', `${rank} of ${suitNames[suit]}`);
    item.classList.toggle('red-suit', suit === '♥' || suit === '♦');
    return item;
  });
  for (let index = 0; index < faceDown; index++) {
    const card = document.createElement('li');
    card.className = 'face-down';
    card.setAttribute('aria-label', 'Face-down card');
    cards.push(card);
  }
  list.replaceChildren(...cards);
}

function render() {
  const current = session;
  const finished = current?.stage === 'showdown';
  const result = finished ? showdown(current) : null;
  opening.hidden = current !== null || unreadable;
  playing.hidden = current === null;
  settlement.hidden = !finished;
  delivery.render(retry !== null);
  element('storage-error').hidden = retry === null;
  discardButton.hidden = !unreadable;
  dealButton.disabled = revealButton.disabled = retry !== null;
  newButton.disabled = retry !== null || delivery.sending;
  revealButton.hidden = finished;
  element('pot').hidden = finished;

  seatElements.forEach((seat, index) => {
    const visible = current && (index === 0 || finished) ? current.hands[index] : [];
    renderCards(seat.querySelector('ul')!, visible, current && !visible.length ? 2 : 0);
    const winning = finished && current.winner === index;
    seat.classList.toggle('winner', winning);
    seat.querySelector('.holdem-rank')!.textContent = result
      ? handName(result.scores[index]) + (winning ? ' · Winner' : '') : '';
  });
  if (!current) return;
  renderCards(element('board'), current.board.slice(0, boardCount[current.stage]));
  element('status').textContent = stageLabel[current.stage][0];
  revealButton.textContent = stageLabel[current.stage][1];

  if (result) {
    const winner = current.winner;
    const received = payout(current);
    const net = received - buyIn;
    const name = handName(result.scores[winner]);
    const prize = gold(pot);
    element('winner').textContent = winner === 0 ? `You win ${prize} with ${name}.` :
      `${seats[winner]} wins ${prize} with ${name}.`;
    element('tie').textContent = result.tied.length > 1
      ? `${result.tied.map(index => seats[index]).join(', ')} tied. A draw among the tied seats decided the winner.` : '';
    element('payout').textContent = gold(received);
    element('net').textContent = `${net > 0 ? '+' : '−'}${gold(Math.abs(net))}`;
    report.value = settlementReport(current);
  }
}

function saveFailed(action: () => void, message: string) {
  retry = action;
  element('error-message').textContent = message;
  render();
  retryButton.focus();
}

function commit(next: Session | null) {
  const moveFocus = retry !== null || session === null || next === null || next.stage === 'showdown';
  try {
    writeSession(window.sessionStorage, next);
  } catch {
    saveFailed(() => commit(next), 'The game could not save this action. Retry to continue from the last saved stage.');
    return;
  }
  retry = null;
  unreadable = false;
  session = next;
  if (!next) {
    report.hidden = element('report-label').hidden = true;
    element('copy-status').textContent = '';
  }
  render();
  if (moveFocus) {
    if (!next) dealButton.focus();
    else if (next.stage === 'showdown') element('result').focus();
    else revealButton.focus();
  }
}

function restore() {
  try {
    session = readSession(window.sessionStorage);
  } catch {
    unreadable = true;
    saveFailed(restore, 'The saved Hold’em session could not be loaded.');
    return;
  }
  const retrying = retry !== null;
  retry = null;
  unreadable = false;
  render();
  if (retrying) {
    if (!session) dealButton.focus();
    else if (session.stage === 'showdown') element('result').focus();
    else revealButton.focus();
  }
}

dealButton.addEventListener('click', () => { if (!session && !retry) commit({ ...openSession(), delivery: delivery.start() }); });
revealButton.addEventListener('click', () => {
  if (session && session.stage !== 'showdown' && !retry) commit(revealNext(session));
});
newButton.addEventListener('click', () => { if (session?.stage === 'showdown' && !retry && !delivery.sending) commit(null); });
retryButton.addEventListener('click', () => retry?.());
discardButton.addEventListener('click', () => { if (unreadable) commit(null); });
element('copy').addEventListener('click', async () => {
  const status = element('copy-status');
  try {
    await navigator.clipboard.writeText(report.value);
    status.textContent = 'Copied. Share it with your GM.';
  } catch {
    report.hidden = element('report-label').hidden = false;
    report.focus();
    report.select();
    status.textContent = 'Report selected. Copy it manually or take a screenshot.';
  }
});

restore();
