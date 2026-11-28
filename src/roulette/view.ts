import { connectCasinoDelivery } from '../rooms/casino-delivery';
import { surfaceNavigation } from '../site-navigation';
import '../style.css';
import './roulette.css';
import {
  affordableWager, beginSpin, gold, minimumOpening, openSession, outsideBets, pocketColor,
  requestCashOut, settlementReport, settleSpin, spinPayout, wheel, type Bet, type Session,
} from './rules';
import { readSession, writeSession } from './session';

const slice = 360 / wheel.length;
const segments = wheel.map((pocket, index) =>
  `var(--pocket-${pocketColor(pocket)}) ${index * slice}deg ${(index + 1) * slice}deg`);
const labels = wheel.map((pocket, index) => {
  const angle = index * 2 * Math.PI / wheel.length;
  const left = 50 + Math.sin(angle) * 41;
  const top = 50 - Math.cos(angle) * 41;
  return `<span style="left:${left}%;top:${top}%">${pocket}</span>`;
});

document.title = 'Roulette · Casino Corrupt · Galaxy Grown';
document.querySelector('#app')!.innerHTML = `
<header><a href="./" class="brand">✦ <span>GALAXY GROWN</span></a></header>
${surfaceNavigation('Casino Corrupt')}
<main class="roulette">
  <h1>Casino Corrupt <span>Roulette</span></h1>
  <section class="roulette-table" aria-label="Roulette table">
    <div class="roulette-scene">
      <img src="${import.meta.env.BASE_URL}art/casino-corrupt-roulette.webp" width="1280" height="720"
        alt="A brass robot croupier stands behind a green felt table." decoding="async">
    </div>
    <div class="roulette-layout">
      <div class="roulette-wheel-area">
        <div class="roulette-wheel" aria-hidden="true">
          <div id="roulette-wheel" class="roulette-wheel-ring"
            style="background:conic-gradient(from ${-slice / 2}deg,${segments.join(',')})">${labels.join('')}</div>
          <div class="roulette-wheel-hub"></div>
          <div id="roulette-marker" class="roulette-marker" hidden></div>
        </div>
        <p id="roulette-result" class="roulette-result" role="status"></p>
      </div>
      <div class="roulette-panel">
        <form id="roulette-opening" hidden novalidate>
          <label for="roulette-gold">Opening balance (gp)</label>
          <input id="roulette-gold" inputmode="numeric" autocomplete="off" aria-describedby="roulette-min roulette-opening-error">
          <p id="roulette-min">At least ${minimumOpening} gp in campaign gold.</p>
          <p id="roulette-opening-error" class="error" role="alert"></p>
          <button type="submit" class="roulette-primary">Start session</button>
        </form>
        <div id="roulette-play" hidden>
          <p id="roulette-balance" class="roulette-balance"></p>
          <form id="roulette-betting" novalidate>
            <fieldset>
              <legend>Choose one bet</legend>
              <div id="roulette-outside" class="roulette-outside">
                ${outsideBets.map(bet => `<button type="button" value="${bet}" class="bet-${bet}" aria-pressed="false">${bet}</button>`).join('')}
              </div>
              <label for="roulette-number">Or choose a number</label>
              <select id="roulette-number">
                <option value="">Select 0–36</option>
                ${Array.from({ length: wheel.length }, (_, pocket) =>
                  `<option value="${pocket}">${pocket} · ${pocketColor(pocket)}</option>`).join('')}
              </select>
              <label for="roulette-wager">Wager (gp)</label>
              <input id="roulette-wager" inputmode="numeric" autocomplete="off" value="1" aria-describedby="roulette-bet-error">
              <p id="roulette-bet-error" class="error" role="alert"></p>
            </fieldset>
            <div class="roulette-actions">
              <button type="submit" id="roulette-spin" class="roulette-primary">Spin</button>
              <button type="button" id="roulette-cash">Cash out</button>
            </div>
          </form>
          <p class="roulette-help">Numbers pay 35:1. Color and odd/even pay 1:1. Zero wins only a bet on zero.</p>
        </div>
        <section id="roulette-settlement" aria-labelledby="roulette-title" hidden>
          <h2 id="roulette-title" tabindex="-1">GM settlement</h2>
          <dl class="roulette-totals">
            <div><dt>Starting gold</dt><dd id="roulette-start"></dd></div>
            <div><dt>Final gold</dt><dd id="roulette-final"></dd></div>
            <div><dt>Net</dt><dd id="roulette-net"></dd></div>
          </dl>
          <div class="roulette-actions">
            <button type="button" id="roulette-copy" class="roulette-primary">Copy report</button>
            <button type="button" id="roulette-send" hidden>Send to DM</button>
            <button type="button" id="roulette-new">New session</button>
          </div>
          <p id="roulette-copy-status" role="status"></p>
          <p id="roulette-send-status" role="status"></p>
          <p id="roulette-send-help" hidden>Open Roulette from your seat in Rooms before starting a new session to send its report.</p>
          <label for="roulette-report" id="roulette-report-label" hidden>Settlement report</label>
          <textarea id="roulette-report" rows="4" readonly hidden></textarea>
        </section>
        <div id="roulette-save-error" hidden>
          <p id="roulette-save-message" role="alert"></p>
          <div class="roulette-actions">
            <button id="roulette-retry" type="button">Retry</button>
            <button id="roulette-discard" type="button" hidden>Discard unreadable session</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</main>`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(`roulette-${id}`) as T;
}

const opening = element<HTMLFormElement>('opening');
const openingGold = element<HTMLInputElement>('gold');
const betting = element<HTMLFormElement>('betting');
const numberBet = element<HTMLSelectElement>('number');
const buttons = Array.from(element('outside').querySelectorAll<HTMLButtonElement>('button'));
const wagerInput = element<HTMLInputElement>('wager');
const spinButton = element<HTMLButtonElement>('spin');
const cashButton = element<HTMLButtonElement>('cash');
const newButton = element<HTMLButtonElement>('new');
const retryButton = element<HTMLButtonElement>('retry');
const discardButton = element<HTMLButtonElement>('discard');
const report = element<HTMLTextAreaElement>('report');
const wheelRing = element('wheel');
const backdrop = document.querySelector<HTMLImageElement>('.roulette-scene img')!;
backdrop.addEventListener('error', () => { backdrop.hidden = true; });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const spinDuration = 1_200;

let selected: Bet | null = null;
let session: Session | null = null;
let retry: (() => void) | null = null;
let unreadable = false;
let timer: number | undefined;
let rotation = 0;

const delivery = connectCasinoDelivery('casino-corrupt-roulette', element('send'), element('send-status'), element('send-help'),
  () => session?.phase === 'finished' ? session : null,
  finished => ({ startingGold: finished.startingGold, finalGold: finished.balance }),
  commit, render);

function setRotation(angle: number, animate = false) {
  rotation = angle;
  wheelRing.style.transitionDuration = animate ? `${spinDuration}ms` : '0ms';
  wheelRing.style.transform = `rotate(${rotation}deg)`;
}

function angleFor(pocket: number) {
  return (360 - wheel.findIndex(value => value === pocket) * slice) % 360;
}

function reveal(animate: boolean) {
  if (session?.phase !== 'spinning') return;
  const target = angleFor(session.pending.pocket);
  if (!animate || reducedMotion.matches) {
    setRotation(target);
    commit(settleSpin(session));
    return;
  }
  const distance = (target - rotation % 360 + 360) % 360;
  setRotation(rotation + 4 * 360 + distance, true);
  timer = window.setTimeout(() => {
    timer = undefined;
    if (session?.phase === 'spinning' && !retry) commit(settleSpin(session));
  }, spinDuration);
}

function render() {
  const current = session;
  const spinning = current?.phase === 'spinning';
  const finished = current?.phase === 'finished';
  const last = current?.lastSpin;
  opening.hidden = current !== null || unreadable;
  element('play').hidden = !current || finished;
  element('settlement').hidden = !finished;
  element('save-error').hidden = retry === null;
  discardButton.hidden = !unreadable;
  element('marker').hidden = !last || spinning;
  delivery.render(retry !== null);

  for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === selected));
  betting.querySelector('fieldset')!.disabled = spinning || retry !== null;
  spinButton.disabled = spinning || retry !== null;
  cashButton.disabled = retry !== null || (spinning && current.cashOut);
  newButton.disabled = retry !== null || delivery.sending;
  opening.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button').forEach(control => {
    control.disabled = retry !== null;
  });

  const result = element('result');
  const value = spinning ? (current.cashOut ? 'Finishing the spin before cash-out…' : 'Wheel spinning…') :
    last ? `${last.pocket} · ${pocketColor(last.pocket)} · Payout ${gold(spinPayout(last))}` : '';
  if (result.textContent !== value) result.textContent = value;
  if (current) element('balance').textContent = `Current balance: ${gold(current.balance)}`;
  if (finished) {
    element('start').textContent = gold(current.startingGold);
    element('final').textContent = gold(current.balance);
    element('net').textContent = gold(current.balance - current.startingGold, true);
    report.value = settlementReport(current);
  }
}

function saveFailed(action: () => void, text: string) {
  retry = action;
  window.clearTimeout(timer);
  timer = undefined;
  element('save-message').textContent = text;
  render();
  retryButton.focus();
}

function commit(next: Session | null) {
  const before = session;
  const retrying = retry !== null;
  try {
    writeSession(window.sessionStorage, next);
  } catch {
    saveFailed(() => commit(next), 'The action could not be saved. Retry to continue from the last saved balance.');
    return;
  }
  retry = null;
  unreadable = false;
  session = next;
  if (!next) {
    opening.reset();
    betting.reset();
    selected = null;
    setRotation(0);
    element('opening-error').textContent = '';
    element('bet-error').textContent = '';
    openingGold.removeAttribute('aria-invalid');
    wagerInput.removeAttribute('aria-invalid');
    report.hidden = element('report-label').hidden = true;
    element('copy-status').textContent = '';
  }
  render();
  if (next?.phase === 'spinning' && timer === undefined) {
    if (!before || before.phase !== 'spinning' || retrying) {
      cashButton.focus();
      reveal(true);
    }
  } else if (next?.phase === 'finished' && before?.phase !== 'finished') element('title').focus();
  else if (next?.phase === 'ready' && (before?.phase !== 'ready' || retrying)) spinButton.focus();
  else if (!next) openingGold.focus();
}

function restore() {
  try {
    session = readSession(window.sessionStorage);
  } catch {
    unreadable = true;
    saveFailed(restore, 'The saved roulette session could not be loaded.');
    return;
  }
  unreadable = false;
  retry = null;
  const saved = session;
  if (saved?.phase === 'spinning') reveal(false);
  else {
    if (saved?.lastSpin) setRotation(angleFor(saved.lastSpin.pocket));
    render();
  }
}

function wholeGold(input: HTMLInputElement) {
  const value = input.value.trim();
  return /^\d+$/.test(value) ? Number(value) : NaN;
}

function select(bet: Bet | null) {
  selected = bet;
  numberBet.value = typeof bet === 'number' ? String(bet) : '';
  element('bet-error').textContent = '';
  wagerInput.removeAttribute('aria-invalid');
  render();
}

opening.addEventListener('submit', event => {
  event.preventDefault();
  if (session || retry) return;
  const next = openSession(wholeGold(openingGold), delivery.start());
  element('opening-error').textContent = next ? '' : `Enter a whole number of gp, at least ${minimumOpening}.`;
  openingGold.setAttribute('aria-invalid', String(!next));
  if (next) commit(next);
  else openingGold.focus();
});
buttons.forEach(button => {
  const bet = outsideBets.find(option => option === button.value)!;
  button.addEventListener('click', () => select(bet));
});
numberBet.addEventListener('change', () => select(numberBet.value ? Number(numberBet.value) : null));
betting.addEventListener('submit', event => {
  event.preventDefault();
  if (session?.phase !== 'ready' || retry) return;
  const error = element('bet-error');
  if (selected === null) {
    error.textContent = 'Choose a color, odd or even, or a number.';
    buttons[0].focus();
    return;
  }
  const next = beginSpin(session, selected, wholeGold(wagerInput));
  if (next !== session) {
    error.textContent = '';
    wagerInput.removeAttribute('aria-invalid');
    commit(next);
  } else {
    const maximum = affordableWager(session.balance, selected);
    error.textContent = maximum > 0 ? `Enter a whole-gp wager from 1 to ${maximum}.` :
      'Choose another bet or cash out to settle your balance.';
    wagerInput.setAttribute('aria-invalid', 'true');
    wagerInput.focus();
  }
});
cashButton.addEventListener('click', () => {
  if (session && session.phase !== 'finished' && !retry) {
    const next = requestCashOut(session);
    if (next !== session) commit(next);
  }
});
newButton.addEventListener('click', () => {
  if (session?.phase === 'finished' && !retry && !delivery.sending) commit(null);
});
discardButton.addEventListener('click', () => { if (unreadable) commit(null); });
retryButton.addEventListener('click', () => retry?.());
element('copy').addEventListener('click', async () => {
  const current = session;
  const status = element('copy-status');
  try {
    await navigator.clipboard.writeText(report.value);
    if (session === current) status.textContent = 'Copied. Share it with your GM.';
  } catch {
    if (session !== current) return;
    report.hidden = element('report-label').hidden = false;
    report.focus();
    report.select();
    status.textContent = 'Report selected. Copy it manually or take a screenshot.';
  }
});

restore();
