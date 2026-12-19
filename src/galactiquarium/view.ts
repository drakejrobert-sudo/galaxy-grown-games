import { isSitesBuild, surfaceNavigation } from '../site-navigation';
import { defense } from './defense';
import { barracuda, lasers, aquariums, chow, nextFoodTier, invaderName, guppy, idol, level, pellet, shop, species, tank, type AquariumId } from './definitions';
import { buy, canCollectDuringDefense, createAquarium, defend, interact, invaderHealth, nextInvader, offer, type Aquarium, type Point } from './rules';
import { soundtrack } from './audio';
import { controls } from './input';
import { flakeVisual } from './flake-visual';
import { openProgress, type Clear } from './progress';
import { reef } from './reef';
import type { mount } from './runtime';
import './aquarium.css';

const app = document.querySelector<HTMLElement>('#app')!;
const get = (id: string) => document.getElementById(id)!;
const back = '<a class="back" href="./#/games">Back to Games</a>';
const help = `Feed your fish regularly. Pale green fish with drooping fins need food now. Collect stars, raise four adults and build the Nova Incubator. Hold on the Snapper to defend your reef.`;
const portrait = `<svg viewBox="0 0 240 160" aria-hidden="true">
  <defs><linearGradient id="fin" x2="0" y2="1"><stop stop-color="#ff4286"/><stop offset=".56" stop-color="#ff9a3e"/><stop offset="1" stop-color="#fff7cb"/></linearGradient></defs>
  <path fill="#ff5385" d="M82 84Q28 22 6 27Q3 60 29 80Q5 111 10 137Q45 129 82 84M102 42Q96 18 113 5L175 40"/>
  <path fill="url(#fin)" d="M51 81C110 6 213 12 228 78C214 147 115 155 51 81"/>
  <path fill="#ffe368" d="M143 91Q101 77 88 126Q133 132 143 91"/>
  <circle cx="186" cy="67" r="26" fill="ivory"/><circle cx="191" cy="67" r="20" fill="#24204d"/>
  <circle cx="198" cy="60" r="7" fill="white"/><circle cx="184" cy="74" r="3" fill="white"/>
  <path d="M202 94Q211 102 218 91" stroke="#532452" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path fill="#8cfff5" d="M123 41L128 58L144 62L128 67L123 84L118 67L102 62L118 58Z"/>
  <circle cx="90" cy="79" r="5" fill="ivory"/><circle cx="147" cy="46" r="4" fill="ivory"/>
</svg>`;
document.title = 'Galactiquarium · Galaxy Grown';
app.innerHTML = `<section id="start">
  ${surfaceNavigation('Galactiquarium')}
  <main><div id="cover">${portrait}</div><article>
  <small>✦ &nbsp; ${level.name}</small><h1>Galacti<span>quarium</span></h1>
  <p>${help}</p>
  <label class="peace"><input type="checkbox" role="switch" id="peaceful"> Peaceful mode · No invasions</label>
  <div class="start-actions"><button id="startRun" class="primary">Start aquarium</button>
  <button id="startGrotto" hidden>Play Prism Grotto</button>
  <button id="startGuide">How to play</button></div>
  <button id="playtestGrotto" class="dm-playtest" hidden>Playtest Prism Grotto</button>
  ${back}</article></main></section>
  <main id="game" hidden>
    <header><strong id="tank-name">✦ &nbsp;Starlight Reef</strong><b id="cash"></b><span id="count"></span>
      <button id="mute" aria-label="Mute aquarium audio" aria-pressed="false">Mute</button>
      <button id="pause">Ⅱ &nbsp;Pause</button></header>
    <div id="ocean"><div id="tank" tabindex="0" role="application" aria-label="Aquarium. Use arrows then Space to feed, collect or fire at an invader. P pauses.">
      <div id="canvas"></div><div id="alert" hidden></div><div id="marks"></div><i hidden class="cursor"></i>
    </div></div>
    <aside><div id="goal"><small id="project">Nova Incubator</small>
      <div id="assembly" aria-hidden="true"><i>✧</i><i>◈</i><i>✦</i></div>
      <div id="progress"></div></div>
      <div id="shop">${shop.map(item => `<button id="${item.id}"></button>`).join('')}</div>
    </aside>
    <footer role="status" id="feedback"></footer>
  </main>
  <dialog aria-labelledby="aquarium-dialog-title"></dialog>`;
get('cover').prepend(reef());
const modal = app.querySelector('dialog')!;
const audio = soundtrack();
function browserStorage() {
  try { return window.localStorage; } catch { return undefined; }
}
const progress = openProgress(browserStorage());
function updateAvailability() {
  get('startGrotto').hidden = !progress.current.reef;
}
updateAvailability();
get('mute').onclick = () => {
  const muted = audio.toggle();
  get('mute').setAttribute('aria-pressed', String(muted));
  label('mute', muted ? 'Unmute' : 'Mute');
};
let canPlaytest = false;
let isPlaytest = false;
const playtestShortcut = get('playtestGrotto');
function showPlaytestAccess() {
  if (!playtestShortcut.isConnected) return;
  playtestShortcut.hidden = !canPlaytest;
  const resultShortcut = document.getElementById('resultPlaytest');
  if (resultShortcut) resultShortcut.hidden = !canPlaytest;
}
async function loadPlaytestAccess() {
  try {
    const response = await fetch('/api/galactiquarium/playtest', { cache: 'no-store' });
    canPlaytest = response.ok && (await response.json()).allowed === true;
  } catch { canPlaytest = false; }
  showPlaytestAccess();
}
const startPlaytest = () => start({ aquarium: 'grotto', playtest: true });
let meals = 0;
let combat = false;
let warning = false;
let shot: Aquarium['shot'];
let state: Aquarium;
let runtime: ReturnType<typeof mount> | undefined;
let generation = 0;
let feedbackUntil = 0;
let listeners: AbortController | undefined;
let clear = () => {};
const field = get('tank');
const marks = get('marks');
const overlay: HTMLElement[] = [];
function mark(index: number, p: Point, kind: string, text: string) {
  if (!overlay[index]) overlay.push(marks.appendChild(document.createElement('i')));
  const el = overlay[index];
  if (el.className !== kind) el.className = kind;
  if (el.textContent !== text) el.textContent = text;
  el.style.left = p.x / tank.width * 100 + '%';
  el.style.top = p.y / tank.height * 100 + '%';
  el.hidden = false;
  return el;
}
function draw() {
  let i = 0;
  for (const d of state.food) {
    const el = mark(i++, d, 'pellet pellet-' + d.tier, '');
    if (d.tier !== 0) continue;
    const { sway, tilt, spread, opacity } = flakeVisual(d.id, d.y, d.life);
    el.style.setProperty('--flake-sway', sway + 'cqw');
    el.style.setProperty('--flake-tilt', tilt + 'deg');
    el.style.setProperty('--flake-spread', spread + 'px');
    el.style.setProperty('--flake-opacity', String(opacity));
  }
  for (const d of state.stars) {
    const crystal = d.value === barracuda.income, prism = d.value === idol.income;
    mark(i++, d, (crystal ? 'coin crystal' : prism ? 'coin prism' : 'coin') + (d.life < 3 ? ' fading' : ''),
      crystal ? '♦' : prism ? '◈' : '★');
  }
  if (!state.enemy) for (const f of state.fish) {
    if (state.fish.some(h => h.hunt?.prey === f.id)) mark(i++, f, 'hunted', '');
    if (f.species === 'barracuda' && f.hunger >= barracuda.hungry) {
      const cue = f.hunt ? (f.hunt.elapsed + 1e-9 >= barracuda.windup ? '!' : Math.ceil(barracuda.windup - f.hunt.elapsed) + 's')
        : Math.ceil(barracuda.starvation - f.hunger) + 's';
      mark(i++, { x: f.x, y: f.y - 42 }, 'hunger', cue);
    }
  }
  for (const e of state.effects) mark(i++, { x: e.x, y: Math.max(26, e.y - 72 + 45 * (e.until - state.time)) }, 'effect', e.text);
  i = defense(state, mark, i);
  for (; i < overlay.length; i++) overlay[i].hidden = true;
}
function say(text: string) {
  if (!text) return;
  get('feedback').textContent = text;
  feedbackUntil = state.time + 2;
}
function label(id: string, text: string) {
  if (get(id).textContent !== text) get(id).textContent = text;
}
function update() {
  if (state.status === 'paused') return pause();
  if (state.status !== 'running') return result();
  while (meals < state.meals) {
    meals++;
    audio.cue('eat');
  }
  const enemy = state.enemy;
  if (state.shot !== shot) {
    shot = state.shot;
    if (shot) {
      audio.cue('plasma');
      if (shot.hit) audio.cue('hit');
    }
  }
  if (combat !== !!enemy) {
    combat = !!enemy;
    clear();
    audio.combat(combat);
    field.classList.toggle('combat', combat);
    field.classList.toggle('thief-raid', enemy?.kind === 'thief');
    if (combat) field.focus({ preventScroll: true });
    else {
      const recovered = state.bursts.some(b => b.kind === 'recovered');
      const won = recovered || state.bursts.some(b => b.kind === 'victory');
      if (won) audio.cue('victory');
      say(recovered ? 'Loot recovered! Collect it now.'
        : won ? 'Reef safe! Feeding resumed.' : 'Invader gone · Feeding resumed');
    }
  }
  if (warning !== (state.arrival !== undefined)) {
    warning = state.arrival !== undefined;
    get('alert').hidden = !warning;
    field.classList.toggle('warning', warning);
    if (warning) {
      audio.prepareCombat();
      audio.cue('alert');
    }
  }
  if (state.arrival !== undefined)
    label('alert', invaderName[nextInvader(state)] + ' in ' + Math.ceil(state.arrival - state.time) + 's'
      + (nextInvader(state) === 'thief' ? ' · Bank loose credits' : ''));
  draw();
  const snapshot = [state.credits, state.fish.length, state.parts, state.raised, state.foodTier, state.pelletLimit, state.laser, combat, state.ending].join();
  if (get('shop').dataset.snapshot !== snapshot) {
    get('shop').dataset.snapshot = snapshot;
    updateShop();
  }
  if (state.ending) label('feedback', state.farewells.length ? 'Starvation · Out of supplies' : 'Fish eaten · Out of supplies');
  else if (enemy) {
    const tell = enemy.kind === 'thief'
      ? (enemy.exitAt !== undefined ? 'Escaping' : enemy.searchUntil !== undefined ? 'Circling' : 'Stealing loose credits')
        + (enemy.haul ? ' · Carrying ◆ ' + enemy.haul : '') + ' · Hold to fire'
      : enemy.phase === 'windup' ? 'Jaws opening!' : enemy.phase === 'lunge' ? 'Snapper lunges!' : 'Hold to fire';
    label('feedback', invaderName[enemy.kind] + ' ' + enemy.hp + '/' + invaderHealth(enemy.kind) + ' · ' + tell);
  }
  else if (state.fish.some(f => f.hunt)) label('feedback', state.fish.length >= guppy.max
    ? 'Hunting · Tank full!' : state.credits < guppy.cost ? 'Hunting · Collect credits!' : 'Hunting · Buy a Guppy to redirect!');
  else if (state.fish.some(f => f.species === 'barracuda' && f.hunger >= barracuda.hungry))
    label('feedback', 'Hungry Barracuda · Buy a Guppy!');
  else if (warning) label('feedback', nextInvader(state) === 'thief'
    ? 'Collect loose stars and prisms before the thief reaches them' : 'Get ready to defend your fish');
  else if (state.time >= feedbackUntil) {
    label('feedback', !state.fish.length ? 'Buy a Star Guppy to restock your reef.'
      : state.fish.some(f => f.hunger >= species[f.species].warning) ? 'Feed pale fish with drooping fins!'
      : chow[state.foodTier].symbol + ' ' + chow[state.foodTier].name + ' ' + pellet.price + ' · Collect ★ ' + guppy.income
        + (state.fish.some(f => f.species === 'idol') ? ' / ◈ ' + idol.income : ''));
  }
}
function updateShop() {
  label('cash', '◆ ' + state.credits);
  label('count', state.fish.length + ' fish');
  const level = aquariums[state.aquarium];
  const part = level.parts[state.parts];
  label('progress', state.parts + '/' + level.parts.length + ' parts · ' + state.raised + ' adults' + (state.raised < part.adults ? ' · Need ' + part.adults : ' ✓'));
  Array.from(get('assembly').children).forEach((el, i) => el.classList.toggle('built', i < state.parts));
  for (const item of shop) {
    const button = get(item.id) as HTMLButtonElement;
    const { name, price, reason } = offer(state, item);
    if (item.id === 'laser') button.hidden = state.peaceful;
    button.disabled = !!reason || state.ending;
    const text = reason === 'Max level' || reason === 'Tank full' || reason === 'Raise 1 adult' ? reason : '◆ ' + price;
    const nextTier = nextFoodTier(state.foodTier);
    const current = chow[state.foodTier], next = chow[nextTier];
    const hint = item.id === 'laser' ? (state.laser === 0 ? lasers[1].rate + ' shots/sec' : lasers[2].damage + ' damage per hit')
      : item.id === 'barracuda' ? 'Eats fish · ♦ ' + barracuda.income
      : item.id === 'food' ? next.nutrition + '× nutrition'
      : item.id === 'capacity' ? 'Active pellet limit' : item.id === 'fish' ? 'Steady earner'
      : item.id === 'idol' ? 'Bigger drops · hungrier' : 'Build next part';
    const swatch = item.id === 'food' ? '<i aria-hidden="true" class="food-icon pellet-' + nextTier + '"></i>' : '';
    const html = `<span>${swatch}${name}</span><em>${hint}</em><b>${text}</b>`;
    if (button.dataset.label !== html) { button.innerHTML = html; button.dataset.label = html; }
    if (item.id === 'barracuda') button.setAttribute('aria-label', name + ' · Eats fish · ' + text);
    button.title = item.id === 'food'
      ? current.name + ' active. ' + (state.foodTier === 2 ? 'Fully upgraded.' : next.name + ' gives ' + next.nutrition + '× nutrition' + (state.foodTier === 1 ? ', keeps fish full longer, and stays in the water 6 seconds longer.' : ' and keeps fish full longer.'))
      : reason || (item.id === 'idol' ? 'Drops 44 credits as an adult; needs food sooner' : name);
  }

}
function showDialog(focus: string) {
  if (!modal.open) modal.showModal();
  get(focus).focus();
}
function dialog(title: string, message: string, action: string, onClick: () => void, aquarium: AquariumId = state.aquarium) {
  modal.dataset.screen = 'message';
  modal.innerHTML = `<small>✦ &nbsp;${aquariums[aquarium].name}</small><h2 id="aquarium-dialog-title">${title}</h2><p>${message}</p>
    <button class="primary" id="continue">${action}</button>${back}`;
  get('continue').onclick = onClick;
  showDialog('continue');
}
type GuideOrigin = 'start' | 'pause';
let guideOrigin: GuideOrigin | undefined;
function guide(origin: GuideOrigin) {
  guideOrigin = origin;
  modal.dataset.screen = 'guide';
  modal.innerHTML = `<h2 id="aquarium-dialog-title">How to play</h2>
    <div class="guide-body" tabindex="0" role="region" aria-label="Aquarium rules">
      <h3>Feed &amp; collect</h3>
      <p>Tap near fish to drop food for 5 credits. You can have up to three pellets in the water at first. Buy more slots for this run without changing food quality. Feed pale green fish with drooping fins first. Collect gold stars from adult Star Guppies. Nebula Idols drop bigger prisms but get hungry sooner.</p>
      <h3>Upgrade &amp; hatch</h3>
      <p>Upgrade Space Flakes to Galactic Pellets (double nutrition), then Nova Pellets (triple nutrition and 6 extra seconds in the water). Raise four adults and buy all three Nova Incubator parts.</p>
      <h3>Feed the hunter</h3>
      <p>Void Barracudas eat fish, even each other. They hunt after 30 seconds, picking the cheapest species first and then the youngest. Watch for brackets and glowing eyes. Buy a Guppy before the bite to redirect the chase. Once prey runs out, restock within 15 seconds of hunger. Each meal pays 50 credits. Tap pink crystals for 100 each.</p>
      <h3>Defend the reef</h3>
      <p>Upgrade your laser for faster fire, then double damage. Upgrades last one run.</p>
      <p>Hold on an invader to fire. Feeding and shopping pause during attacks. In Prism Grotto you can still tap loose stars and prisms while the Credit Thief is in the tank. Choose Peaceful mode before starting to play without invasions.</p>
      <h3>Keyboard &amp; sound</h3>
      <p>Use arrows or WASD to aim, Space or Enter to act, and P or Esc to pause. On iPhone, Silent Mode can silence audio; tap Mute then Unmute to request playback.</p>
    </div>
    <button class="primary" id="guideBack">${origin === 'pause' ? 'Back to pause' : 'Back to start'}</button>`;
  get('guideBack').onclick = closeGuide;
  showDialog('guideBack');
}
function closeGuide() {
  if (!guideOrigin) return;
  const origin = guideOrigin;
  guideOrigin = undefined;
  if (origin === 'pause') pauseMenu('pauseGuide');
  else {
    modal.close();
    get('startGuide').focus();
  }
}
function pauseMenu(focus = 'continue') {
  modal.dataset.screen = 'pause';
  modal.innerHTML = `<h2 id="aquarium-dialog-title">Aquarium paused</h2>
    <button class="primary" id="continue">Resume</button>
    <div class="pause-actions"><button id="restart">Restart</button><button id="pauseGuide">How to play</button></div>
    ${back}`;
  get('continue').onclick = () => {
    if (document.hidden) return;
    modal.close();
    state.status = 'running';
    field.focus();
    audio.resume();
    audio.combat(!!state.enemy);
    runtime?.play();
  };
  get('restart').onclick = () => start({ aquarium: state.aquarium, playtest: isPlaytest });
  get('pauseGuide').onclick = () => guide('pause');
  showDialog(focus);
}
function pause() {
  if (!runtime || modal.open) return;
  state.status = 'paused';
  runtime.stop();
  audio.pause();
  clear();
  pauseMenu();
}
function dispose() {
  generation++;
  audio.close();
  listeners?.abort();
  runtime?.dispose();
  runtime = undefined;
  overlay.length = 0;
  marks.replaceChildren();
  field.querySelector<HTMLElement>('.cursor')!.hidden = true;
}
function summary(run: Pick<Clear, 'raised' | 'collected' | 'time'>) {
  return `${run.raised} adults raised · ◆ ${run.collected} collected · ${Math.floor(run.time / 60)}m ${Math.floor(run.time % 60)}s`;
}

function completed(aquarium: AquariumId, run: Clear, photo?: HTMLCanvasElement, advanceFailed = false, playtest = false) {
  const info = aquariums[aquarium];
  const message = advanceFailed ? 'Prism Grotto could not open. You can try again when WebGL 2 is available.'
    : aquarium === 'reef' ? 'Something is stirring inside…' : 'The beacon lights up the grotto.';
  const storageNotice = playtest ? '<br>Playtest run'
    : progress.sessionOnly ? '<br>Progress is available for this visit only.' : '';
  dialog(info.victory, message + '<br>' + summary(run) + storageNotice, 'Play again',
    () => start({ aquarium, playtest }), aquarium);
  if (photo) modal.querySelector('h2')!.after(photo);
  if (aquarium === 'reef') {
    const replay = get('continue');
    replay.classList.remove('primary');
    const next = document.createElement('button');
    next.id = 'advance';
    next.className = 'primary';
    next.textContent = 'Next aquarium';
    next.onclick = () => {
      if (next.disabled) return;
      next.disabled = true;
      void start({ aquarium: 'grotto', onFailure: () => completed(aquarium, run, photo, true) });
    };
    const mode = document.createElement('label');
    mode.className = 'peace result-peace';
    mode.innerHTML = '<input type="checkbox" id="nextPeaceful" role="switch"> Peaceful mode';
    const setting = get('peaceful') as HTMLInputElement;
    const toggle = mode.querySelector('input')!;
    toggle.checked = setting.checked;
    toggle.onchange = () => { setting.checked = toggle.checked; };
    const shortcut = document.createElement('button');
    shortcut.id = 'resultPlaytest';
    shortcut.className = 'dm-playtest';
    shortcut.textContent = 'Playtest Prism Grotto';
    shortcut.hidden = !canPlaytest;
    shortcut.onclick = startPlaytest;
    replay.before(mode, next);
    replay.after(shortcut);
    next.focus();
  }
}

function result() {
  const aquarium = state.aquarium;
  const won = state.status === 'won';
  const info = aquariums[aquarium];
  let photo: HTMLCanvasElement | undefined;
  const run = { completedAt: Date.now(), time: state.time, raised: state.raised, collected: state.collected };
  if (won) {
    if (!isPlaytest) {
      progress.complete(aquarium, run);
      updateAvailability();
    }
    try { photo = runtime?.photograph(); } catch { /* A dropped context cannot undo the clear. */ }
    label('cash', '◆ ' + state.credits);
    label('progress', info.parts.length + '/' + info.parts.length + ' parts · ' + info.victory.replace(/!$/, ''));
    get('assembly').lastElementChild?.classList.add('built');
  }
  dispose();
  if (won) return completed(aquarium, run, photo, false, isPlaytest);
  dialog(aquarium === 'reef' ? 'Reef out of supplies' : 'Grotto out of supplies',
    'There is no way to raise another adult with the remaining food and credits. Keep a feeding reserve next time.<br>' + summary(run),
    'Play again', () => start({ aquarium, playtest: isPlaytest }));
}
type Start = { recover?: boolean; aquarium?: AquariumId; onFailure?: () => void; playtest?: boolean };
async function start({ recover = false, aquarium = 'reef', onFailure, playtest = false }: Start = {}) {
  if (!recover && (playtest ? !canPlaytest || aquarium !== 'grotto'
    : aquarium === 'grotto' && !progress.current.reef)) return;
  dispose();
  const id = generation;
  guideOrigin = undefined;
  modal.close();
  get('start').hidden = true;
  get('game').hidden = false;
  get('game').inert = true;
  delete get('shop').dataset.snapshot;
  if (!recover) {
    isPlaytest = playtest;
    state = createAquarium(crypto.getRandomValues(new Uint32Array(1))[0],
      (get('peaceful') as HTMLInputElement).checked, aquarium);
  }
  const info = aquariums[state.aquarium];
  label('tank-name', '✦  ' + info.name + (isPlaytest ? ' · Playtest' : ''));
  label('project', info.project);
  combat = warning = false;
  shot = state.shot;
  field.classList.remove('combat', 'warning', 'thief-raid');
  get('alert').hidden = true;
  meals = state.meals;
  if (!recover) audio.resume(info.track);
  state.status = 'paused';
  label('feedback', 'Opening aquarium…');
  function failed() {
    if (id !== generation) return;
    state.status = 'paused';
    clear();
    dispose();
    if (onFailure) return onFailure();
    dialog('Aquarium interrupted', 'The reef needs WebGL 2. Check graphics support or your connection. Your run is frozen.',
      'Try again', () => start({ recover: true }));
  }
  try {
    const { mount } = await import('./runtime');
    if (id !== generation) return;
    runtime = mount(get('canvas'), state, update, failed);
    listeners = new AbortController();
    clear = controls(field, (p, radius) => {
      const before = state.food.length;
      say(interact(state, p, radius));
      if (state.food.length > before) audio.cue('drop');
      update();
    }, listeners.signal, () => !!state.enemy, (point, radius) => {
      defend(state, point, radius);
      if (point) update();
    }, (p, radius) => canCollectDuringDefense(state, p, radius));
    get('game').inert = false;
    if (!recover && aquarium === 'grotto' && !playtest) {
      progress.advance(Date.now());
      onFailure = undefined;
    }
    state.status = 'running';
    say(recover ? 'Aquarium restored' : 'Tap near a fish to drop food');
    update();
    field.focus({ preventScroll: true });
    if (document.hidden || recover) pause();
    else runtime.play();
  } catch { failed(); }
}
for (const { id } of shop) get(id).onclick = () => {
  say(buy(state, id));
  update();
};
get('startRun').onclick = () => start();
get('startGrotto').onclick = () => start({ aquarium: 'grotto' });
playtestShortcut.onclick = startPlaytest;
if (isSitesBuild) void loadPlaytestAccess();
if (progress.current.reef && progress.current.advancedAt === undefined)
  completed('reef', progress.current.reef);
get('startGuide').onclick = () => guide('start');
get('pause').onclick = pause;
modal.oncancel = e => e.preventDefault();
window.addEventListener('keydown', e => {
  if (e.repeat || !['Escape', 'p', 'P'].includes(e.key)) return;
  if (guideOrigin) {
    e.preventDefault();
    if (e.key === 'Escape') closeGuide();
    return;
  }
  if (!runtime) return;
  e.preventDefault();
  if (modal.open) get('continue').click();
  else pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('blur', pause);
window.addEventListener('pagehide', () => { clear(); dispose(); });
window.addEventListener('pageshow', e => { if (e.persisted && state && (state.status === 'paused' || state.status === 'running')) void start({ recover: true }); });
