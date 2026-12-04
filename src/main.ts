import { isSitesBuild, surfaceNavigation } from './site-navigation';
import { assignedFlight } from './rooms/flight';
import type { JoinedRoom, RoomReport } from './rooms/types';
import type Phaser from 'phaser';
import './style.css';
import './bomber.css';
import type { FlightScene } from './game/scene';
import type { ThreeFlight } from './game/three/flight';
import { createBomberInput, createGunnerInput, createInput, createLifeSupportInput, createSpaceBomberInput, createSpaceLifeInput, createSpaceGunnerInput } from './game/input';
import {
  boardingScoreFor, boardingScoreMode, boardingResultText, boardingOutcome, boardingVictoryBonus,
  BOARDING_LIFE_PRACTICE_CONFIG, type BoardingState,
  boardingPilotScore, boardingPilotOutcome, boardingPilotResultText, pilotCourseRandom, type BoardingPilotState, type SpaceBattlePilotState,
  spaceGunnerResultText, spaceGunnerScoreFor,
  bomberResultText, bomberScoreFor, difficultyFor, parseTotal, resultText, scoreFor,
  gunnerResultText, gunnerScoreFor, spaceBattlePilotResultText, spaceBattlePilotScoreFor,
  spaceBattleBomberResultText, spaceBattleBomberScoreFor,
  spaceLifeResultText, spaceLifeScoreFor, SPACE_LIFE_MAX_INTEGRITY,
  lifeSupportResultText, lifeSupportScoreFor, LIFE_SUPPORT_MAX_INTEGRITY,
  rateScore, DURATION, WIDTH, HEIGHT, SPACE_BATTLE_STARTING_FUEL, type FlightConfig, type Role, type Situation, type ScoreMode,
} from './game/rules';

document.title = 'Galaxy Grown · Flight Deck';
const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
<header><a href="./" class="brand">✦ <span>GALAXY GROWN</span></a><span class="tag">FLIGHT DECK · PROTOTYPE</span></header>
${surfaceNavigation('Flight Deck')}
<main>
<section id="setup" class="setup">
  <div class="intro"><p class="eyebrow">CREW CHALLENGE 01</p><h1>A steady hand.<br>A galaxy of trouble.</h1><p class="lede">Choose your station, face the danger ahead, and bring your individual score back to the GM.</p><div class="details"><span>60-second challenge</span><span>Role-specific systems</span><span>Solo run</span></div></div>
  <form id="flight-form" class="panel">
    <h2>Prepare for flight</h2>
    <p id="room-flight-assignment" class="help" role="status" hidden></p>
    <div class="fields"><label>Situation<select id="situation"><option>Asteroid Field</option><option>Space Battle</option><option>Boarding Party</option></select></label><label>Crew position<select id="role"><option>Pilot</option><option id="role-gunner">Gunner</option><option id="role-bomber">Bomber</option><option id="role-life-support">Life Support</option></select></label></div>
    <label id="pilot-renderer-field" hidden>Cockpit view<select id="pilot-renderer"><option value="3d">3D cockpit</option><option value="classic">Classic (Phaser)</option></select></label>
    <label for="total">Check total <span class="muted">including modifiers</span></label>
    <input id="total" name="total" type="text" autocomplete="off" placeholder="Enter your final total" aria-describedby="total-help error" required />
    <p id="total-help" class="help">Roll once before starting: 1d20 + your Dexterity (Acrobatics) modifier. Include applicable proficiency only once; enter the final total. Negative totals are allowed. Select Natural 1 separately if the d20 shows 1.</p>
    <label class="check"><input type="checkbox" id="natural-one" /> I rolled a natural 1</label>
    <div class="readout" aria-live="polite"><span>CHALLENGE DIFFICULTY</span><strong id="difficulty">Awaiting check</strong><p id="impairment">Standard engine</p></div>
    <p id="error" class="error" role="alert"></p>
    <button id="start" class="primary" type="submit"><span id="start-label">Start challenge</span> <span>↗</span></button>
    <button id="practice-launcher" type="button" hidden>Practice launcher</button>
    <div id="life-practice-setup" class="practice-result-actions" hidden>
      <button id="life-practice-classic" type="button">Practice in Classic</button>
      <button id="life-practice-3d" type="button">Practice in 3D</button>
    </div>
    <p id="load-status" class="help" role="status" aria-live="polite"></p>
    <p id="controls-help" class="help">Arrow keys / WASD to steer. On touch screens, hold and drag in the flight area. The ship follows at its movement speed.</p>
  </form>
</section>
<section id="play" hidden>
  <div class="play-heading"><div><h2 id="mode-label" class="eyebrow">ASTEROID FIELD / PILOT</h2></div><div class="play-actions"><button id="practice-exit" type="button" hidden>Back to setup</button><button id="pause" type="button">Pause</button></div></div>
  <div id="flight-hud" class="hud">
    <div><span>TIME LEFT</span><strong id="time">60s</strong></div>
    <div><span id="health-label">HULL</span><strong id="hull">3 / 3</strong></div>
    <div id="fuel-wrap" hidden><span id="fuel-label" data-notice="normal" aria-live="polite">FUEL</span><strong id="fuel">${SPACE_BATTLE_STARTING_FUEL.toFixed(1)}s</strong></div>
    <div><span>SCORE</span><strong id="score">300</strong></div>
  </div>
  <p id="flight-status" class="flight-status"></p>
  <div class="flight-stage"><div class="flight-viewport"><div class="flight-wrap"><div id="canvas" aria-label="Asteroid field. Steer with arrow keys, WASD, or touch." role="application" tabindex="0"></div><p id="pilot-feedback" class="pilot-feedback" role="status" hidden></p><div id="pause-overlay" hidden><h2 id="pause-title">Challenge paused</h2><p id="pause-reason">Your timer is stopped.</p><p id="play-help" class="help"></p><button id="resume" class="primary" type="button">Resume challenge</button><button id="abandon" type="button">Back to setup</button></div></div></div><div id="action-rail" class="action-rail" hidden><button id="fire-action" class="action action-fire" type="button" hidden>Fire</button><button id="action" class="action action-mine" type="button" hidden>Launch mine</button></div></div>
  <div id="practice-result" hidden>
    <h3 id="practice-outcome">Direct hit</h3>
    <div class="practice-result-actions">
      <button id="practice-start" class="primary" type="button" aria-describedby="practice-outcome">Start challenge</button>
      <button id="practice-retry" type="button">Try again</button>
    </div>
  </div>
  <div id="life-practice-result" hidden>
    <h3 id="life-practice-outcome"></h3>
    <div class="practice-result-actions">
      <button id="life-practice-retry" class="primary" type="button">Retry encounter</button>
      <button id="life-practice-compare" type="button"></button>
    </div>
  </div>
  <div id="route-controls" class="route-controls" aria-label="Life Support routing switch" hidden><button id="route-thrusters" type="button" aria-pressed="false"><span>▲</span>Thrusters<small>1</small></button><button id="route-shields" type="button" aria-pressed="true"><span>●</span>Shields<small>2</small></button><button id="route-guns" type="button" aria-pressed="false"><span>✛</span>Guns<small>3</small></button></div>
  <div id="platform-controls" class="platform-controls" aria-label="Platformer controls" hidden><button id="move-left" type="button">◀ Left</button><button id="move-right" type="button">Right ▶</button><button id="jump" type="button">Jump</button></div>
  <div id="routing-info" class="routing-info" hidden><p id="routing-status" class="routing-status" role="status" aria-live="polite" aria-atomic="true"></p></div>
</section>
<section id="results" class="panel results" hidden>
  <p class="eyebrow">FLIGHT REPORT</p><h1 id="outcome"></h1><div class="final-score"><strong id="final-score"></strong><span>RATING / 100</span></div>
  <p id="rating-band" class="rating-band"></p><p id="raw-points" class="raw-points"></p>
  <textarea id="summary" readonly aria-label="Flight result summary" rows="6"></textarea>
  <p class="help">Share this report with your GM. They decide what happens next.</p>
  <div class="actions"><button id="submit-room-report" class="primary" type="button" hidden>Submit to DM</button><button id="copy" class="primary" type="button">Copy score report</button><button id="pilot-retry" type="button" hidden>Retry</button><button id="pilot-compare" type="button" hidden></button><button id="again" type="button">Back to setup</button></div><p id="copy-status" role="status"></p><p id="submit-room-status" role="status"></p>
</section>
</main><footer>One crew. A galaxy of possibilities.<span>Playtest build · Scoring and balance are provisional.</span></footer>`;
const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const total = get<HTMLInputElement>('total'), natural = get<HTMLInputElement>('natural-one');
const roleSelect = get<HTMLSelectElement>('role');
const situationSelect = get<HTMLSelectElement>('situation');
const roomFlight = isSitesBuild && typeof location !== 'undefined'
  ? assignedFlight(location.search) : null;
let assignment: JoinedRoom | null = null;
let roomReport: RoomReport | null = null;
let scoredResult: Pick<RoomReport, 'rating' | 'ratingLabel' | 'points' | 'victoryBonus'>;

if (typeof location !== 'undefined') {
  const requested = new URLSearchParams(location.search).get('situation');
  if (requested === 'asteroid-field' || requested === 'space-battle' || requested === 'boarding-party') situationSelect.value = requested === 'boarding-party' ? 'Boarding Party' : requested === 'space-battle' ? 'Space Battle' : 'Asteroid Field';
}
let scene: FlightScene | null = null;
const canvas = get('canvas');
const pilotRenderer = get<HTMLSelectElement>('pilot-renderer');
const pilotFeedback = get('pilot-feedback');
const fuelWrap = get('fuel-wrap');
const fuelLabel = get('fuel-label');
const fuelValue = get('fuel');
const action = get<HTMLButtonElement>('action');
const practiceLauncher = get<HTMLButtonElement>('practice-launcher');
const practiceExit = get('practice-exit');
const practiceResult = get('practice-result');
const fireAction = get<HTMLButtonElement>('fire-action');
const actionRail = get('action-rail');
const routeControls = get('route-controls');
const platformControls = get('platform-controls');
const routeButtons = [get<HTMLButtonElement>('route-thrusters'), get<HTMLButtonElement>('route-shields'), get<HTMLButtonElement>('route-guns')];
const input = createInput(canvas);
const gunnerInput = createGunnerInput(canvas);
const touchShootingHelp = 'Tap to shoot. Hold and drag to keep firing.';
const boardingHelp: Record<Role, string> = {
  Pilot: 'Follow the teal rings and weave around asteroids and wreckage. If you miss a ring, dodge missiles or probes. Steer with arrows / WASD or hold and drag from where you touch. Diamond rings mark salvage bonuses. Plus rings repair hull.',
  Gunner: `${touchShootingHelp} Aim through the canopy. Shoot probes once and armored shuttles twice. A bright amber ring marks a new target. A red ring marks one about to hit. Target the carrier between launches. Aim with mouse or arrows/WASD. Click, press Space/Enter, or use Fire to shoot. Flight is automatic.`,
  Bomber: 'Look out the rear window during automatic flight. Tap or drag and release above the rack to place a mine. Mouse hover previews; primary release launches. Left/Right or A/D rotates aim; Down/S aims straight aft. Space/Enter or Launch mine fires once using the preview. Bright rings mark new craft. Mines drift toward the carrier after arming and can intercept craft before the breach line.',
  'Life Support': `${touchShootingHelp} Shoot boarders when they raise rifles. Red lasers hurt on arrival and keep coming after a kill; surviving enemies advance. Shoot the glowing target beside a side door while boarders cross its bay to vent them. Late shots can miss the crossing. Aim with mouse or arrows/WASD. Click, press Space/Enter, or use Fire to shoot.`,
};
const spaceGunnerInput = createSpaceGunnerInput(canvas, fireAction);
const spaceGunnerHelp = `${touchShootingHelp} Ship flies automatically. Aim with mouse or arrows/WASD. Click, press Space/Enter, or use Fire to shoot.`;
const bomberInput = createBomberInput(canvas, action);
const spaceBomberInput = createSpaceBomberInput(canvas, action);
const lifeSupportInput = createLifeSupportInput(canvas, routeButtons);
const spaceLifeInput = createSpaceLifeInput({ left: get('move-left'), right: get('move-right'), jump: get('jump') });
let game: Phaser.Game | null = null;
let run3d: ThreeFlight | null = null;
let shownPilotMode: Situation | null = null;
let pilotCourseSeed = 0;

function dispose3d() {
  const run = run3d;
  run3d = null;
  run?.dispose();
  pilotFeedback.hidden = true;
}
function fallBackToClassic() {
  resetSetup();
  pilotRenderer.value = 'classic';
  get('error').textContent = 'The 3D cockpit is unavailable. Start the challenge in Classic view.';
}
let loading = false;
let launchPending = false;
let pauseOnReady = false;
let config: FlightConfig = { total: 10, naturalOne: false };
let role: Role = 'Pilot';
let situation: Situation = 'Asteroid Field';
let practice = false;
type PracticeRenderer = 'classic' | '3d';
let lifePractice: PracticeRenderer | undefined;
function usesCockpitPilot() { return situation === 'Boarding Party' && role === 'Pilot'; }
function canCompareSpacePilot() { return situation === 'Space Battle' && role === 'Pilot' && !roomFlight; }
function usesRifleControls() {
  return (situation === 'Space Battle' && role === 'Gunner') ||
    (situation === 'Boarding Party' && (role === 'Gunner' || role === 'Life Support'));
}
let inFlight = false;
let paused = false;
let playfieldRefreshFrame: number | null = null;
function cancelPlayfieldRefresh() {
  if (playfieldRefreshFrame === null) return;
  cancelAnimationFrame(playfieldRefreshFrame);
  playfieldRefreshFrame = null;
}
function playfieldIsMeasurable() {
  if (get('play').hidden) return false;
  const bounds = canvas.getBoundingClientRect();
  return bounds.width > 0 && bounds.height > 0;
}
function refreshPlayfield() {
  if (!game || !playfieldIsMeasurable()) return;
  // refresh() sizes from cached parent bounds before rereading them. Hidden
  // setup/results can cache zero bounds, so measure the visible layout first.
  game.scale.getParentBounds();
  game.scale.refresh();
}
function schedulePlayfieldRefresh() {
  if (!game || !playfieldIsMeasurable() || playfieldRefreshFrame !== null) return;
  playfieldRefreshFrame = requestAnimationFrame(() => {
    playfieldRefreshFrame = null;
    refreshPlayfield();
  });
}
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(schedulePlayfieldRefresh).observe(canvas);
}
function show(section: string) {
  app.setAttribute('data-screen', section);
  if (section !== 'play') cancelPlayfieldRefresh();
  for (const id of ['pilot-retry', 'pilot-compare']) get(id).hidden = true;
  for (const id of ['setup', 'play', 'results']) get(id).hidden = id !== section;
}
function sizeSummary() {
  const summary = get<HTMLTextAreaElement>('summary');
  if (get('results').hidden) return;
  summary.style.height = 'auto';
  const border = Math.max(0, (summary.offsetHeight || 0) - (summary.clientHeight || 0));
  summary.style.height = `${summary.scrollHeight + border}px`;
}
function fillSummary(text: string) {
  get<HTMLTextAreaElement>('summary').value = text;
  sizeSummary();
  if (roomFlight) {
    roomReport = { ...scoredResult, text, outcome: get('outcome').textContent ?? '' };
    roomFlight.savePending(roomReport);
    updateRoomReportButton(false);
  }
}
function showRating({ rating, ratingLabel, points, victoryBonus }: typeof scoredResult) {
  get('final-score').textContent = String(rating);
  get('rating-band').textContent = ratingLabel;
  const bonus = victoryBonus ? ` · Victory bonus +${victoryBonus} points` : '';
  get('raw-points').textContent = `${points} raw points${bonus} · Provisional GM advisory`;
}
function showRatedResult(mode: ScoreMode, points: number, failed: boolean, victoryBonus = 0) {
  const { rating, band, capped } = rateScore(mode, points, failed);
  const ratingLabel = `${band}${capped ? ` · capped after ${mode === 'boarding-pilot' ? 'course failure' : 'system failure'}` : ''}`;
  scoredResult = { rating, ratingLabel, points, victoryBonus };
  showRating(scoredResult);
}
function updateRoomReportButton(sent: boolean) {
  const submit = get<HTMLButtonElement>('submit-room-report');
  submit.hidden = sent;
  submit.disabled = false;
  get('submit-room-status').textContent = sent ? 'Report submitted to your DM.' : '';
}
function restoreRoomReport(report: RoomReport, sent: boolean) {
  roomReport = report;
  show('results');
  get('outcome').textContent = report.outcome;
  showRating(report);
  get<HTMLTextAreaElement>('summary').value = report.text;
  sizeSummary();
  updateRoomReportButton(sent);
}
async function loadRoomAssignment() {
  if (!roomFlight) return;
  const message = get('room-flight-assignment');
  message.hidden = false;
  message.textContent = 'Loading your room assignment…';
  get('again').textContent = 'Back to Rooms';
  const pending = roomFlight.pending();
  setLoading(true);
  try {
    assignment = await roomFlight.assignment();
    if (assignment.seat.report) {
      roomFlight.savePending(null);
      restoreRoomReport(assignment.seat.report, true);
      return;
    }
    if (pending && assignment.seat.startedAt !== null) restoreRoomReport(pending, false);
    if (!assignment.situation || !assignment.seat.station) {
      message.textContent = 'Your assignment is pending. Return to Rooms for the latest update.';
      assignment = null;
      return;
    }
    situationSelect.value = assignment.situation;
    roleSelect.value = assignment.seat.station;
    refreshSetup();
    message.textContent = `Room assignment · ${assignment.situation} / ${assignment.seat.station}`;
  } catch (cause) {
    const error = cause instanceof Error ? cause.message : 'Your room assignment could not be loaded.';
    message.textContent = error + ' Return to Rooms or reload to try again.';
    if (pending) {
      restoreRoomReport(pending, false);
      get('submit-room-status').textContent = error;
    }
  } finally {
    setLoading(false);
  }
}
window.addEventListener('resize', sizeSummary);
function refreshSetup() {
  const parsed = parseTotal(total.value);
  get('difficulty').textContent = parsed === null ? 'Awaiting valid check' : difficultyFor(parsed);
  const selectedSituation: Situation = situationSelect.value === 'Boarding Party' ? 'Boarding Party' : situationSelect.value === 'Space Battle' ? 'Space Battle' : 'Asteroid Field';
  const gunnerOption = get<HTMLOptionElement>('role-gunner');
  const bomberOption = get<HTMLOptionElement>('role-bomber');
  const lifeSupportOption = get<HTMLOptionElement>('role-life-support');
  gunnerOption.disabled = false;
  bomberOption.disabled = false;
  lifeSupportOption.disabled = false;
  const selectedRole = roleSelect.value as Role;
  const canSelectPilotView = selectedRole === 'Pilot' &&
    (selectedSituation === 'Boarding Party' || (selectedSituation === 'Space Battle' && !roomFlight));
  get('pilot-renderer-field').hidden = !canSelectPilotView;
  if (canSelectPilotView && shownPilotMode !== selectedSituation) {
    shownPilotMode = selectedSituation;
    pilotRenderer.value = selectedSituation === 'Boarding Party' ? '3d' : 'classic';
  }
  get('life-practice-setup').hidden = Boolean(roomFlight) || selectedSituation !== 'Boarding Party' || selectedRole !== 'Life Support';
  practiceLauncher.hidden = selectedSituation !== 'Asteroid Field' || selectedRole !== 'Bomber';
  const asteroidRolls: Record<Role, string> = {
    Pilot: 'your Dexterity (Acrobatics) modifier',
    Gunner: 'your character’s Dexterity-based ranged attack modifier',
    Bomber: 'your Intelligence (Investigation) modifier',
    'Life Support': 'your Intelligence (Arcana) modifier',
  };
  get('total-help').textContent = selectedSituation === 'Asteroid Field'
    ? `Roll once before starting: 1d20 + ${asteroidRolls[selectedRole]}. Include applicable proficiency only once; enter the final total. Negative totals are allowed. Select Natural 1 separately if the d20 shows 1.`
    : 'Roll the check your GM requests, add your modifiers, and enter the total here. Negative totals are allowed.';

  get('impairment').textContent = selectedRole === 'Pilot'
    ? natural.checked ? 'Overloaded engine · 60% movement speed (playtest)' : 'Standard engine'
    : selectedRole === 'Gunner'
      ? natural.checked ? 'Overheated gun · half normal fire rate (playtest)' : 'Standard weapon cooling'
      : selectedRole === 'Bomber'
        ? natural.checked ? 'Mine blast target · half normal area (playtest)' : 'Standard mine blast target'
        : selectedSituation === 'Space Battle'
          ? natural.checked ? 'Half heart icons · extra overload icons (playtest)' : 'Standard heart and overload icons'
          : natural.checked ? 'Half heart packets · extra overload packets (playtest)' : 'Standard repair and overload packet mix';
  get('controls-help').textContent = selectedRole === 'Pilot'
    ? 'Arrow keys / WASD to steer. On touch screens, hold and drag in the flight area. The ship follows at its movement speed.'
    : selectedRole === 'Gunner'
      ? selectedSituation === 'Space Battle' ? spaceGunnerHelp : 'Ship flies automatically. Touch: tap, hold, or drag to aim and fire. Mouse: move to aim, then click or hold to fire.'
      : selectedRole === 'Bomber'
        ? selectedSituation === 'Space Battle'
          ? 'Ship weaves automatically. Aim behind the aft rack: tap or drag and release to choose a landing point up to 100px away. Mines also explode on ships during travel. Mouse hover previews; release launches. Left/Right or A/D rotates aim; Down/S aims straight aft; Space/Enter or Launch mine fires once using the previewed direction and distance. Amber means ready. Clean passes are harmless.'
          : 'Ship flies automatically. Tap behind the aft rack or drag and release to launch up to 100px away. Mouse hover previews; primary release launches. Left/Right or A/D aims; Down/S selects straight aft. Space/Enter or Launch mine fires once per press. Mines explode on asteroids during travel. Only ship collisions cost hull; missed asteroids pass safely.'
        : selectedSituation === 'Space Battle'
          ? 'Move with Left/Right or A/D and jump with Up/W/Space. Stand beside a blue panel for 1.5 seconds to repair it automatically; progress is kept when you move away. Touch uses Left, Right, and Jump.'
          : 'Tap a matching bay or its system button to route the packet. Use Left/Right or A/D to turn the routing switch. Use 1, 2, or 3 to choose a system directly. Match power symbols to bays. Hearts routed to Shields restore up to 1 integrity. Send overloads to Guns; a mistake costs 2 integrity, other mistakes cost 1. Packets route at the switch.';
  if (selectedSituation === 'Boarding Party') {
    get('controls-help').textContent = boardingHelp[selectedRole];
    if (selectedRole === 'Life Support') get('impairment').textContent = natural.checked ? 'Sluggish airlocks · twice-normal recharge (playtest)' : 'Standard rifle and airlocks';
  }
  if (canSelectPilotView && selectedSituation === 'Space Battle' && pilotRenderer.value === '3d') {
    get('controls-help').textContent += ' An amber edge points toward an incoming shot outside the cockpit view.';
  }
  get('error').textContent = '';
}
total.addEventListener('input', refreshSetup); natural.addEventListener('change', refreshSetup);
pilotRenderer.addEventListener('change', refreshSetup);
roleSelect.addEventListener('change', refreshSetup);
situationSelect.addEventListener('change', refreshSetup);
if (typeof location !== 'undefined') refreshSetup();
function setPaused(value: boolean, interrupted = false) {
  if (!inFlight) return;
  paused = value;
  if (run3d) run3d.setActive(!value);
  else if (scene) scene.activeFlight = !value;
  input.enable(!value && role === 'Pilot', usesCockpitPilot());
  spaceGunnerInput.enable(!value && usesRifleControls());
  gunnerInput.enable(!value && situation === 'Asteroid Field' && role === 'Gunner');
  bomberInput.enable(!value && situation === 'Asteroid Field' && role === 'Bomber');
  spaceBomberInput.enable(!value && situation !== 'Asteroid Field' && role === 'Bomber');
  lifeSupportInput.enable(!value && situation === 'Asteroid Field' && role === 'Life Support');
  spaceLifeInput.enable(!value && situation === 'Space Battle' && role === 'Life Support');
  get('pause-reason').textContent = interrupted
    ? 'Play paused after an interruption. Resume when ready.' : practice ? 'The drill is paused.' : 'Your timer is stopped.';
  get('pause-overlay').hidden = !value;
  get('pause').textContent = value ? 'Resume' : 'Pause';
  if (value) get('resume').focus(); else get('canvas').focus();
}
get('pause').addEventListener('click', () => setPaused(!paused));
get('resume').addEventListener('click', () => setPaused(false));
window.addEventListener('keydown', e => { if (inFlight && e.code === 'Escape') { e.preventDefault(); setPaused(!paused); } });
window.addEventListener('blur', () => { if (inFlight) setPaused(true); else if (launchPending) pauseOnReady = true; });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (inFlight) setPaused(true); else if (launchPending) pauseOnReady = true;
});
function resetSetup() {
  launchPending = false; pauseOnReady = false;
  inFlight = false; if (scene) scene.activeFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); spaceLifeInput.enable(false); paused = false;
  dispose3d();
  get('pause-overlay').hidden = true; show('setup'); total.focus();
}
get('abandon').addEventListener('click', resetSetup);
window.addEventListener('pagehide', () => { if (run3d) resetSetup(); });
get('again').addEventListener('click', () => {
  if (roomFlight) location.assign('./#/rooms');
  else resetSetup();
});
practiceExit.addEventListener('click', resetSetup);
for (const button of [practiceExit, get('pause'), get('resume'), get('abandon')]) {
  button.addEventListener('keydown', event => {
    // Preserve native button activation while the practice launcher listens on window.
    if (practice && (event.code === 'Enter' || event.code === 'Space')) event.stopPropagation();
  });
}
function preparePlayLayout() {
  get('play').setAttribute('data-role', role);
  get('play').setAttribute('data-situation', situation);
  get('play').setAttribute('data-practice', String(practice));
  get('play').setAttribute('data-renderer', run3d ? '3d' : 'classic');
  get('flight-hud').hidden = practice;
  practiceResult.hidden = true;
  get('life-practice-result').hidden = true;
  get('play').setAttribute('data-encounter-complete', 'false');
  practiceExit.hidden = !practice;
  get('pause').hidden = false;
  action.hidden = role !== 'Bomber';
  action.textContent = 'Launch mine';
  const rifle = usesRifleControls();
  fireAction.hidden = !rifle;
  fireAction.textContent = 'Fire';
  actionRail.hidden = role !== 'Bomber' && !rifle;
  routeControls.hidden = role !== 'Life Support' || situation !== 'Asteroid Field';
  get('routing-info').hidden = routeControls.hidden;
  platformControls.hidden = role !== 'Life Support' || situation !== 'Space Battle';
}
const fuelNotices = { normal: 'FUEL', low: 'LOW FUEL', pickup: 'FUEL PICKUP' };
function updateFuelHud(fuel: number, pickupFlash: number) {
  const quantity = `${fuel.toFixed(1)}s`;
  if (fuelValue.textContent !== quantity) fuelValue.textContent = quantity;

  const notice = pickupFlash > 0 ? 'pickup' : fuel <= 5 ? 'low' : 'normal';
  const label = fuelNotices[notice];
  if (fuelLabel.textContent !== label) {
    fuelLabel.setAttribute('data-notice', notice);
    fuelLabel.textContent = label;
  }
}
function launch() {
  cancelPlayfieldRefresh();
  refreshPlayfield();
  const startPaused = pauseOnReady || document.hidden;
  launchPending = false;
  pauseOnReady = false;
  if (run3d) run3d.attach(canvas);
  else {
    const random = usesCockpitPilot() || canCompareSpacePilot() ? pilotCourseRandom(pilotCourseSeed) : undefined;
    scene!.begin(config, situation, role, practice, random);
  }
  lifeSupportInput.reset();
  get('routing-status').textContent = 'Waiting for a packet · Selected: Shields';
  get('routing-status').setAttribute('data-outcome', 'waiting');
  routeButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === 1)));
  input.enable(role === 'Pilot', usesCockpitPilot());
  spaceGunnerInput.enable(usesRifleControls());
  gunnerInput.enable(situation === 'Asteroid Field' && role === 'Gunner');
  bomberInput.enable(situation === 'Asteroid Field' && role === 'Bomber');
  spaceBomberInput.enable(situation !== 'Asteroid Field' && role === 'Bomber');
  lifeSupportInput.enable(situation === 'Asteroid Field' && role === 'Life Support');
  spaceLifeInput.enable(situation === 'Space Battle' && role === 'Life Support');
  inFlight = true; paused = false;
  get('pause').textContent = 'Pause'; get('pause-overlay').hidden = true;
  get('pause-title').textContent = practice ? 'Practice paused' : 'Challenge paused';
  get('resume').textContent = practice ? 'Resume practice' : 'Resume challenge';
  fuelWrap.hidden = situation !== 'Space Battle' || role !== 'Pilot';
  if (!fuelWrap.hidden) updateFuelHud(SPACE_BATTLE_STARTING_FUEL, 0);
  get('health-label').textContent = role === 'Life Support' ? 'INTEGRITY' : 'HULL';
  get('time').textContent = `${DURATION}s`;
  get('score').textContent = '0';
  get('hull').textContent = role === 'Life Support'
    ? situation === 'Space Battle' ? `${SPACE_LIFE_MAX_INTEGRITY} / ${SPACE_LIFE_MAX_INTEGRITY}` : `${LIFE_SUPPORT_MAX_INTEGRITY} / ${LIFE_SUPPORT_MAX_INTEGRITY}` : '3 / 3';
  get('mode-label').textContent = `${situation.toUpperCase()} / ${role.toUpperCase()}${run3d ? ' · 3D COCKPIT' : ''}`;
  get('play-help').textContent = role === 'Pilot'
    ? situation === 'Space Battle'
      ? 'Collect fuel cells · Evade ships and fire · Arrow keys / WASD or hold and drag' +
        (run3d ? ' · Amber edges warn of off-screen shots' : '')
      : 'Avoid asteroids · Arrow keys / WASD · Hold and drag to steer'
    : role === 'Gunner'
      ? situation === 'Space Battle' ? spaceGunnerHelp : 'Automatic flight · Touch to aim/fire · Mouse to aim, click to fire'
      : role === 'Bomber'
        ? situation === 'Space Battle'
          ? 'Automatic weaving · Tap/drag-release aft: choose range · Mines hit in flight · ←/→ or A/D aim · ↓/S straight aft · Space/Enter or Launch mine fires · Amber means ready'
          : 'Automatic flight · Tap/drag-release aft: choose range · Mines hit in flight · ←/→ or A/D aim · ↓/S straight aft · Space/Enter or Launch mine fires once'
        : situation === 'Space Battle'
          ? 'Stomp orange fires; side contact hurts · Blue panels warn then shoot sparks: jump/dodge, stand nearby for 1.5s to repair · Progress is kept · Hearts heal · Avoid overloads'
          : 'Match packet symbols at the switch · Left/Right or A/D · 1/2/3 · Tap a bay or system button · Hearts → Shields (+1 integrity) · Overloads → Guns (a mistake costs 2 integrity)';
  canvas.setAttribute('aria-label', situation === 'Space Battle'
    ? role === 'Gunner' ? `Space battle gunner station. ${spaceGunnerHelp}` : role === 'Bomber'
      ? 'Space battle bomber station. Automatic weaving. Tap behind the aft rack or drag and release to choose a landing point up to 100 logical pixels away; mines explode on ships during travel. Mouse hover previews and primary release launches. Left/Right or A/D rotates aim, Down/S selects straight aft. Space/Enter or Launch mine launches once when ready using the previewed direction and distance. Clean passes are harmless.'
      : role === 'Life Support'
        ? 'Space battle life support. Move left or right and jump between platforms. Stomp orange fires from above; side contact hurts. Dodge or jump over sparks from blue panels; automatically repair panels by standing nearby for 1.5 seconds; progress is kept when leaving. Touch controls are below the playfield.'
        : 'Space battle pilot station. Collect fuel and evade enemy ships and fire with arrow keys, WASD, or touch.'
    : role === 'Pilot' ? 'Asteroid field. Steer with arrow keys, WASD, or touch.'
    : role === 'Gunner' ? 'Asteroid gunner station. Ship flies automatically. Tap, hold, or drag with touch; move a mouse to aim and click or hold to fire.'
    : role === 'Bomber' ? 'Asteroid bomber station. Automatic flight. Tap behind the aft rack or drag and release to launch up to 100 logical pixels. Mouse hover previews; primary release launches. Left/Right or A/D rotates aim; Down/S selects straight aft. Space/Enter or Launch mine fires once per press. Mines explode on contact during travel.'
    : 'Asteroid Life Support station. Route matching packets with Left and Right, A and D, number keys 1 through 3, or tap a bay or its system button.');
  const impairment = role === 'Pilot' ? 'overloaded engine'
    : role === 'Gunner' ? 'overheated gun'
      : role === 'Bomber' ? 'half-area mine blast target' : 'half hearts and extra overloads';
  const standard = role === 'Pilot' ? 'Standard engine'
    : role === 'Gunner' ? 'Standard weapon cooling'
      : role === 'Bomber' ? 'Standard mine blast target' : situation === 'Space Battle' ? 'Standard icon mix' : 'Standard packet mix';
  get('flight-status').textContent = `${difficultyFor(config.total)} · Check ${config.total} · ${config.naturalOne ? `Natural 1: ${impairment}` : standard}`;
  if (situation === 'Boarding Party') {
    get('play-help').textContent = boardingHelp[role];
    canvas.setAttribute('aria-label', `Boarding Party / ${role}. ${boardingHelp[role]}`);
    get('flight-status').textContent = `${difficultyFor(config.total)} · Check ${config.total} · ${config.naturalOne ? 'Natural 1: ' + (role === 'Life Support' ? 'double airlock recharge' : impairment) : 'Standard station systems'}`;
  }
  if (lifePractice) {
    get('mode-label').textContent = `CORRIDOR PRACTICE · ${lifePractice === '3d' ? '3D' : 'CLASSIC'}`;
    get('flight-status').textContent = 'Shoot when the boarder exposes their rifle or the airlock switch lights up.';
  } else if (practice) {
    get('mode-label').textContent = 'LAUNCHER PRACTICE';
    get('flight-status').textContent = 'Place a mine in the approaching asteroid’s path.';
  }
  if (startPaused) setPaused(true);
  else {
    run3d?.setActive(true);
    canvas.focus();
  }
}
function setLoading(value: boolean) {
  loading = value;
  get<HTMLButtonElement>('start').disabled = value || Boolean(roomFlight && !assignment);
  practiceLauncher.disabled = value;
  total.disabled = value; natural.disabled = value;
  roleSelect.disabled = value || Boolean(roomFlight);
  situationSelect.disabled = value || Boolean(roomFlight);
  pilotRenderer.disabled = value;
  for (const id of ['pilot-retry', 'pilot-compare', 'again', 'life-practice-classic', 'life-practice-3d', 'life-practice-retry', 'life-practice-compare']) get<HTMLButtonElement>(id).disabled = value;
  get('start-label').textContent = value && !practice ? 'Loading flight…' : 'Start challenge';
  get('load-status').textContent = value
    ? lifePractice ? 'Preparing corridor practice…' : practice ? 'Preparing launcher practice…' : 'Preparing the game. Your challenge will start when it is ready.'
    : '';
}
get('flight-form').addEventListener('submit', e => {
  e.preventDefault();
  return startFlight(false);
});
practiceLauncher.addEventListener('click', () => startFlight(true));
get('practice-retry').addEventListener('click', () => startFlight(true));
get('practice-start').addEventListener('click', () => startFlight(false));
get('life-practice-classic').addEventListener('click', () => startFlight(true, undefined, 'classic'));
get('life-practice-3d').addEventListener('click', () => startFlight(true, undefined, '3d'));
get('life-practice-retry').addEventListener('click', () => startFlight(true, undefined, lifePractice));
get('life-practice-compare').addEventListener('click', () => {
  void startFlight(true, undefined, lifePractice === '3d' ? 'classic' : '3d');
});
get('pilot-retry').addEventListener('click', () => startFlight(false));
get('pilot-compare').addEventListener('click', () => {
  if (loading || launchPending) return;
  pilotRenderer.value = pilotRenderer.value === '3d' ? 'classic' : '3d';
  void startFlight(false, pilotCourseSeed);
});

async function startFlight(drill: boolean, sameCourseSeed?: number, encounter?: PracticeRenderer) {
  if (loading || launchPending || (roomFlight && !assignment)) return;
  const parsed = drill ? 15 : parseTotal(total.value);
  if (parsed === null) {
    if (practice) resetSetup();
    get('error').textContent = 'Enter a whole-number check total, including modifiers.';
    total.focus();
    return;
  }
  config = encounter ? BOARDING_LIFE_PRACTICE_CONFIG : { total: parsed, naturalOne: !drill && natural.checked };
  situation = assignment?.situation ?? (situationSelect.value === 'Boarding Party'
    ? 'Boarding Party' : situationSelect.value === 'Space Battle' ? 'Space Battle' : 'Asteroid Field');
  role = assignment?.seat.station ?? roleSelect.value as Role;
  if (encounter && (roomFlight || situation !== 'Boarding Party' || role !== 'Life Support')) return;
  const supportsPilotViews = usesCockpitPilot() || canCompareSpacePilot();
  const useThree = encounter === '3d' || (!drill && supportsPilotViews && pilotRenderer.value === '3d');
  lifePractice = encounter;
  const onRendererFailure = encounter ? unavailableLifePractice3d : fallBackToClassic;
  if (supportsPilotViews) pilotCourseSeed = sameCourseSeed ?? Math.floor(Math.random() * 0x100000000);
  get('error').textContent = '';
  practice = drill;
  launchPending = true;
  if (useThree) {
    setLoading(true);
    try {
      const callbacks = {
        onTimingInterruption: () => setPaused(true, true),
        onFailure: onRendererFailure,
      };
      if (encounter) {
        const { prepareBoardingLifePractice3d } = await import('./game/three/boarding-life-practice');
        run3d = prepareBoardingLifePractice3d({
          ...callbacks, readFrame: () => spaceGunnerInput.readFrame(), onStep: showLifePracticeStep,
        });
      } else if (usesCockpitPilot()) {
        const { prepareBoardingPilot3d } = await import('./game/three/boarding-pilot');
        run3d = prepareBoardingPilot3d(config, pilotCourseSeed, { ...callbacks, readInput: input.read, onStep: showBoardingPilotStep });
      } else {
        const { prepareSpaceBattlePilot3d } = await import('./game/three/space-battle-pilot');
        run3d = prepareSpaceBattlePilot3d(config, pilotCourseSeed, { ...callbacks, readInput: input.read, onStep: showSpacePilotStep });
      }
    } catch {
      onRendererFailure();
      setLoading(false);
      return;
    }
  }
  if (roomFlight && !drill) {
    setLoading(true);
    try {
      await roomFlight.start(situation, role);
    } catch (cause) {
      dispose3d();
      launchPending = false;
      pauseOnReady = false;
      get('error').textContent = cause instanceof Error ? cause.message : 'Could not start the assigned challenge.';
      return;
    } finally {
      setLoading(false);
    }
  }
  if (useThree) {
    try {
      if (!run3d) return;
      if (game) {
        game.destroy(true);
        game = null;
        scene = null;
        canvas.replaceChildren();
      }
      preparePlayLayout();
      show('play');
      launch();
    } catch {
      onRendererFailure();
    } finally {
      setLoading(false);
    }
    return;
  }
  if (!game) {
    setLoading(true);
    try {
      const { Phaser, FlightScene } = await import('./game/runtime');
      if (!scene) {
        scene = new FlightScene('flight');
        scene.onTimingInterruption = () => setPaused(true, true);
        scene.readBoardingFrame = () => {
          const aim = spaceGunnerInput.readFrame(), mines = spaceBomberInput.readFrame();
          return {
            first: {...aim.first, ...(role === 'Bomber' ? mines.first : {})},
            continued: {...aim.continued, ...(role === 'Bomber' ? mines.continued : {})},
          };
        };
        scene.readInput = input.read;
        scene.readGunnerFrame = () => gunnerInput.readFrame();
        scene.readSpaceGunnerFrame = () => spaceGunnerInput.readFrame();
        scene.readBomberFrame = () => bomberInput.readFrame();
        scene.readSpaceBomberFrame = () => spaceBomberInput.readFrame();
        scene.readLifeSupportInput = lifeSupportInput.read;
        scene.readSpaceLifeFrame = () => spaceLifeInput.readFrame();
        attachSceneCallbacks(scene);
      }
      preparePlayLayout();
      show('play');
      get('flight-status').textContent = practice ? 'Starting practice…' : 'Starting challenge…';
      // Scene plugins (including events) do not exist until Phaser boots.
      scene.onReady = launch;
      game = new Phaser.Game({ type: Phaser.CANVAS, parent: 'canvas', width: WIDTH, height: HEIGHT,
        backgroundColor: '#101528', scene: [scene], banner: false,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        render: { antialias: true } });
    } catch (error) {
      console.error('Flight startup failed', error);
      game = null;
      scene = null;
      canvas.replaceChildren();
      resetSetup();
      get('error').textContent = 'The flight could not start. Try again, or reload the page if it keeps happening.';
    } finally {
      setLoading(false);
    }
  } else { preparePlayLayout(); show('play'); launch(); }
}
function unavailableLifePractice3d() {
  resetSetup();
  get('error').textContent = 'The 3D corridor is unavailable. You can practice the same encounter in Classic.';
}
function showLifePracticeStep(state: BoardingState) {
  if (!state.finished) return;
  inFlight = false;
  spaceGunnerInput.enable(false);
  dispose3d();
  get('pause').hidden = true;
  actionRail.hidden = true;
  get('play').setAttribute('data-encounter-complete', 'true');
  get('flight-status').textContent = '';
  get('life-practice-outcome').textContent = state.ejected ? 'Boarder ejected' : state.shotBoarders
    ? 'Boarder stopped' : state.airlocks.some(lock => lock.cooldown > 0) ? 'Airlock opened empty' : 'Boarder crossed';
  get('life-practice-compare').textContent = lifePractice === '3d' ? 'Try in Classic' : 'Try in 3D';
  get('life-practice-result').hidden = false;
  get('life-practice-retry').focus();
}
function showBoardingPilotStep(s: BoardingPilotState) {
  const points = boardingPilotScore(s);
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  get('score').textContent = String(points);
  get('flight-status').textContent = `${difficultyFor(config.total)} · Check ${config.total}${config.naturalOne ? ' · Natural 1: 60% strafe' : ''} · Rings ${s.cleared}/15`;
  const in3d = run3d !== null;
  if (in3d) {
    const warning = s.attack && s.elapsed < s.attack.launchAt ? s.attack : null;
    const feedback = s.feedback && s.feedback.until > s.elapsed ? s.feedback : null;
    const text = warning ? `MISSED RING · ${warning.kind.toUpperCase()} INCOMING` : feedback?.text ?? '';
    pilotFeedback.hidden = !text;
    if (pilotFeedback.textContent !== text) pilotFeedback.textContent = text;
    pilotFeedback.setAttribute('data-danger', String(Boolean(warning || feedback?.danger)));
  }
  if (!s.endReason) return;
  inFlight = false; input.enable(false);
  dispose3d();
  show('results'); get('outcome').textContent = boardingPilotOutcome(s);
  showPilotComparison(in3d);
  showRatedResult('boarding-pilot', points, s.endReason === 'hull');
  fillSummary(boardingPilotResultText(config, s));
  get('copy-status').textContent = ''; get('copy').focus();
}
function showPilotComparison(in3d: boolean) {
  if (roomFlight) return;
  get('pilot-retry').hidden = false;
  const compare = get('pilot-compare');
  compare.hidden = false;
  compare.textContent = in3d ? 'Same course in Classic' : 'Same course in 3D';
}
function showSpacePilotStep(s: SpaceBattlePilotState) {
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  updateFuelHud(s.fuel, s.fuelPickupFlash);
  get('score').textContent = String(spaceBattlePilotScoreFor(s));
  if (s.finished) {
    const in3d = run3d !== null;
    inFlight = false;
    input.enable(false);
    dispose3d();
    show('results');
    showPilotComparison(in3d);
    get('outcome').textContent = s.endReason === 'time' ? 'Battle run complete.' : s.endReason === 'fuel' ? 'Fuel depleted.' : 'Hull depleted.';
    showRatedResult('space-pilot', spaceBattlePilotScoreFor(s), s.endReason === 'hull' || s.endReason === 'fuel' || s.hull <= 0 || s.fuel <= 0);
    fillSummary(spaceBattlePilotResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
}
function attachSceneCallbacks(scene: FlightScene) {
scene.onBoardingPilotStep = showBoardingPilotStep;
scene.onBoardingStep = s => {
  if (lifePractice) { showLifePracticeStep(s); return; }
  if (s.role === 'Bomber') action.textContent = s.cooldown <= 0 ? 'Launch mine · Ready' : 'Mine cooling';
  get('time').textContent = `${Math.ceil(DURATION-s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / ${s.role === 'Life Support' ? 5 : 3}`;
  get('score').textContent = String(boardingScoreFor(s));
  if (s.role === 'Life Support') get('flight-status').textContent = `${difficultyFor(config.total)} · Check ${config.total}${config.naturalOne ? ' · Natural 1: double airlock recharge' : ''} · Boarders ${s.boarders.length} · Incoming lasers ${s.lasers.length}`;
  else get('flight-status').textContent = `${difficultyFor(config.total)} · Check ${config.total}${config.naturalOne ? ' · Natural 1' : ''} · Carrier ${s.disabled ? 'disabled' : s.carrier.hp+'/'+s.carrier.maxHp} · Craft intercepted ${s.intercepted} · Breaches ${s.breaches}`;
  if (!s.finished) return;
  inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false);
  bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); spaceLifeInput.enable(false);
  show('results'); get('outcome').textContent = boardingOutcome(s);
  showRatedResult(boardingScoreMode(s.role), boardingScoreFor(s), s.hull <= 0, boardingVictoryBonus(s));
  fillSummary(boardingResultText(config,s)); get('copy-status').textContent = ''; get('copy').focus();
};
scene.onSpaceGunnerStep = s => {
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  get('score').textContent = String(spaceGunnerScoreFor(s));
  if (s.finished) {
    inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false);
    bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); spaceLifeInput.enable(false);
    show('results');
    get('outcome').textContent = s.endReason === 'hull' ? 'Hull depleted.' : 'Defense complete.';
    showRatedResult('space-gunner', spaceGunnerScoreFor(s), s.hull <= 0);
    fillSummary(spaceGunnerResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
scene.onFlightStep = s => {
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  get('score').textContent = String(scoreFor(s));
  if (s.finished) {
    inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); show('results');
    get('outcome').textContent = s.hull > 0 ? 'Course complete.' : 'Hull depleted.';
    showRatedResult('asteroid-pilot', scoreFor(s), s.hull <= 0);
    fillSummary(resultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
scene.onGunnerStep = s => {
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  get('score').textContent = String(gunnerScoreFor(s));
  if (s.finished) {
    inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); show('results');
    get('outcome').textContent = s.hull > 0 ? 'Field cleared.' : 'Hull depleted.';
    showRatedResult('asteroid-gunner', gunnerScoreFor(s), s.hull <= 0);
    fillSummary(gunnerResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
scene.onBomberStep = s => {
  action.textContent = s.cooldown <= 0 ? 'Launch mine · Ready' : 'Mine cooling';
  if (s.practice) {
    if (s.finished) {
      inFlight = false;
      bomberInput.enable(false);
      get('pause').hidden = true;
      actionRail.hidden = true;
      practiceResult.hidden = false;
      get('flight-status').textContent = '';
      get('practice-start').focus();
    }
    return;
  }
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  get('score').textContent = String(bomberScoreFor(s));
  if (s.finished) {
    inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); show('results');
    get('outcome').textContent = s.hull > 0 ? 'Field cleared.' : 'Hull depleted.';
    showRatedResult('asteroid-bomber', bomberScoreFor(s), s.hull <= 0);
    fillSummary(bomberResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
scene.onLifeSupportStep = s => {
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.integrity} / ${LIFE_SUPPORT_MAX_INTEGRITY}`;
  get('score').textContent = String(lifeSupportScoreFor(s));
  const routes = ['Thrusters', 'Shields', 'Guns'];
  routeButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(routes[index] === s.selectedRoute)));
  const feedback = s.routingFeedback;
  const packetName = feedback?.kind === 'heart' ? 'Heart' : feedback?.kind === 'overload' ? 'Overload' : 'Power';
  const delta = feedback ? `Integrity ${feedback.integrityDelta > 0 ? '+' : ''}${feedback.integrityDelta}` : '';
  const message = feedback
    ? feedback.correct
      ? `${packetName} → ${feedback.selectedRoute} · ${feedback.kind === 'heart' && feedback.integrityDelta === 0 ? 'Already full · ' : ''}${delta}`
      : `${packetName} misrouted to ${feedback.selectedRoute} · Needed ${feedback.expectedRoute} · ${delta}`
    : `Waiting for a packet · Selected: ${s.selectedRoute}`;
  const status = get('routing-status');
  if (status.textContent !== message) status.textContent = message;
  status.setAttribute('data-outcome', feedback ? feedback.correct ? 'correct' : 'incorrect' : 'waiting');
  if (s.finished) {
    inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); show('results');
    get('outcome').textContent = s.integrity > 0 ? 'Systems stabilized.' : 'Systems failed.';
    showRatedResult('asteroid-life-support', lifeSupportScoreFor(s), s.integrity <= 0);
    fillSummary(lifeSupportResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
scene.onSpacePilotStep = showSpacePilotStep;
scene.onSpaceBomberStep = s => {
  action.textContent = s.mineCooldown <= 0 ? 'Launch mine · Ready' : 'Mine cooling';
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.hull} / 3`;
  get('score').textContent = String(spaceBattleBomberScoreFor(s));
  if (s.finished) {
    inFlight = false; input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false); lifeSupportInput.enable(false); show('results');
    get('outcome').textContent = s.hull > 0 ? 'Bombing run complete.' : 'Hull depleted.';
    showRatedResult('space-bomber', spaceBattleBomberScoreFor(s), s.hull <= 0);
    fillSummary(spaceBattleBomberResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
scene.onSpaceLifeStep = s => {
  get('time').textContent = `${Math.ceil(DURATION - s.elapsed)}s`;
  get('hull').textContent = `${s.integrity} / ${SPACE_LIFE_MAX_INTEGRITY}`;
  get('score').textContent = String(spaceLifeScoreFor(s));
  if (s.finished) {
    inFlight = false;
    input.enable(false); gunnerInput.enable(false); spaceGunnerInput.enable(false); bomberInput.enable(false); spaceBomberInput.enable(false);
    lifeSupportInput.enable(false); spaceLifeInput.enable(false); show('results');
    get('outcome').textContent = s.integrity > 0 ? 'Systems stabilized.' : 'Systems failed.';
    showRatedResult('space-life-support', spaceLifeScoreFor(s), s.integrity <= 0);
    fillSummary(spaceLifeResultText(config, s));
    get('copy-status').textContent = ''; get('copy').focus();
  }
};
}
get('copy').addEventListener('click', async () => {
  const summary = get<HTMLTextAreaElement>('summary');
  try { await navigator.clipboard.writeText(summary.value); get('copy-status').textContent = 'Copied. Share it with your GM.'; }
  catch { summary.focus(); summary.select(); get('copy-status').textContent = 'Report selected. Copy it manually, or take a screenshot.'; }
});

if (roomFlight) {
  get('submit-room-report').addEventListener('click', async () => {
    const submit = get<HTMLButtonElement>('submit-room-report');
    if (!roomReport || submit.disabled) return;
    const status = get('submit-room-status');
    submit.disabled = true;
    status.textContent = 'Submitting report…';
    try {
      const saved = await roomFlight.submit(roomReport);
      roomFlight.savePending(null);
      restoreRoomReport(saved, true);
      get('copy').focus();
    } catch (cause) {
      status.textContent = (cause instanceof Error ? cause.message : 'Could not submit the report.')
        + ' You can retry or copy the report.';
      submit.disabled = false;
    }
  });
  void loadRoomAssignment();
}
