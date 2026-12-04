import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as rules from '../src/game/rules.ts';
import * as aftView from '../src/game/boarding-aft-view.ts';
import * as navigation from '../src/site-navigation.ts';
import * as roomFlight from '../src/rooms/flight.ts';

function tick(scene: any, milliseconds: number) {
  scene.game.loop.rawDelta = milliseconds;
  if (scene.activeFlight && !scene.timingPrimed) scene.update(0, milliseconds);
  scene.update(0, milliseconds);
}
function inputModule(factories: Record<string, Function>) {
  return Object.fromEntries(Object.entries(factories).map(([name, factory]) => [name, (...args: unknown[]) => {
    const input = factory(...args);
    return { ...input, readFrame() { const first = input.read(); return { first, continued: first }; } };
  }]));
}

test('deferred first launch recovers from load failure, starts once, and retry reuses game', async () => {
  const elements = new Map<string, any>();
  const windowListeners = new Map<string, Function>();
  function element(id: string): any {
    if (!elements.has(id)) elements.set(id, { hidden: false, value: '', checked: false,
      textContent: '', listeners: new Map(), attributes: new Map(), style: {}, scrollHeight: 260,
      getBoundingClientRect: () => ({ width: 480, height: 560 }),
      focus() {}, select() { this.selected = true; },
      setAttribute(name: string, value: string) { this.attributes.set(name, value); },
      replaceChildren() {},
      addEventListener(type: string, listener: Function) { this.listeners.set(type, listener); },
    });
    return elements.get(id);
  }
  let gameCount = 0;
  let gameShouldFail = false;
  let readyScene: any;
  const scaleRefreshRailStates: boolean[] = [];
  const graphics: any = new Proxy({}, { get: () => () => graphics });
  // Like Phaser, scene plugins are absent before Game initializes the scene.
  class Scene {}
  class Game {
    loop = { rawDelta: 16 };
    scale = { getParentBounds() {}, refresh: () => {
      const selectedRole = element('role').value;
      assert.equal(element('play').attributes.get('data-role'), selectedRole);
      assert.equal(element('action-rail').hidden, selectedRole !== 'Bomber' && !(selectedRole === 'Gunner' && element('situation').value === 'Space Battle') && !(element('situation').value === 'Boarding Party' && ['Gunner','Life Support'].includes(selectedRole)));
      scaleRefreshRailStates.push(element('action-rail').hidden);
    } };
    constructor(config: any) {
      if (gameShouldFail) throw new Error('renderer unavailable');
      gameCount++;
      readyScene = config.scene[0];
      readyScene.game = this;
      assert.equal(readyScene.events, undefined);
      readyScene.add = { graphics: () => graphics };
      readyScene.events = {};
      readyScene.create();
    }
  }
  const phaser = { Scene, Game, CANVAS: 1, Scale: { FIT: 1, CENTER_BOTH: 1 } };
  function load(path: string, modules: Record<string, any>, globals = {}) {
    const exports = {};
    const js = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    runInNewContext(js, { exports, require: (name: string) => {
      assert.ok(name in modules, `Unexpected import: ${name}`); return name === './game/input' ? inputModule(modules[name]) : modules[name];
    }, console, ...globals });
    return exports as any;
  }
  const scenes = load('../src/game/scene.ts', { phaser, './rules': rules, './boarding-aft-view': aftView });
  let spaceGunnerInputEnabled = false;
  let inputEnabled = false, gunnerInputEnabled = false, bomberInputEnabled = false;
  let spaceBomberInputEnabled = false, lifeSupportInputEnabled = false, spaceLifeInputEnabled = false;
  let runtimeImports = 0;
  let runtimeShouldFail = true;
  let copyShouldFail = false;
  let copiedText = '';
  load('../src/main.ts', { './style.css': {}, './bomber.css': {}, './site-navigation': navigation, './rooms/flight': roomFlight,
    get './game/runtime'() {
      runtimeImports++;
      if (runtimeShouldFail) throw new Error('offline');
      return { Phaser: phaser, FlightScene: scenes.FlightScene };
    },
    './game/rules': rules, './game/input': {
      createInput: () => ({ read: () => ({ x: 1, y: 0 }), enable: (v: boolean) => inputEnabled = v }),
      createSpaceGunnerInput: () => ({ read: () => ({ x: 1, y: 0, firing: true }), enable: (v: boolean) => spaceGunnerInputEnabled = v }),
      createGunnerInput: () => ({ read: () => ({ firing: false }), enable: (v: boolean) => gunnerInputEnabled = v }),
      createBomberInput: () => ({ read: () => ({ x: 1, y: 0, placing: true }), enable: (v: boolean) => bomberInputEnabled = v }),
      createSpaceBomberInput: () => ({ read: () => ({ placing: true }), enable: (v: boolean) => spaceBomberInputEnabled = v }),
      createLifeSupportInput: () => ({ read: () => ({ route: 'Shields' }), enable: (v: boolean) => lifeSupportInputEnabled = v, reset() {} }),
      createSpaceLifeInput: () => ({ read: () => ({ x: 0, jump: false }), enable: (v: boolean) => spaceLifeInputEnabled = v }),
    },
  }, {
    document: { querySelector: () => element('app'), getElementById: element, addEventListener() {} },
    window: { addEventListener(type: string, listener: Function) { windowListeners.set(type, listener); } },
    navigator: { clipboard: { async writeText(text: string) {
      if (copyShouldFail) throw new Error('clipboard denied');
      copiedText = text;
    } } }, console: { error() {} },
  });
  element('situation').value = 'Asteroid Field'; element('role').value = 'Pilot';

  const expectedRolls = [
    ['Pilot', 'Dexterity (Acrobatics)'],
    ['Gunner', 'Dexterity-based ranged attack'],
    ['Bomber', 'Intelligence (Investigation)'],
    ['Life Support', 'Intelligence (Arcana)'],
  ];
  for (const [role, modifier] of expectedRolls) {
    element('role').value = role;
    element('role').listeners.get('change')();
    const help = element('total-help').textContent;
    assert.ok(help.includes(modifier));
    assert.match(help, /Roll once before starting: 1d20/);
    assert.match(help, /proficiency only once/);
    assert.match(help, /Negative totals are allowed/);
    assert.match(help, /Natural 1 separately if the d20 shows 1/);
    element('situation').value = 'Space Battle';
    element('situation').listeners.get('change')();
    assert.equal(element('total-help').textContent,
      'Roll the check your GM requests, add your modifiers, and enter the total here. Negative totals are allowed.');
    assert.equal(element('pilot-renderer-field').hidden, role !== 'Pilot');
    if (role === 'Pilot') assert.equal(element('pilot-renderer').value, 'classic');
    element('situation').value = 'Asteroid Field';
    element('situation').listeners.get('change')();
    assert.equal(element('total-help').textContent, help);
  }
  element('role').value = 'Pilot';
  element('role').listeners.get('change')();
  element('total').value = '17'; element('natural-one').checked = true;
  const submit = () => element('flight-form').listeners.get('submit')({ preventDefault() {} });
  await submit();
  assert.equal(gameCount, 0);
  assert.equal(element('setup').hidden, false);
  assert.match(element('error').textContent, /Try again/);
  assert.equal(element('start').disabled, false);
  runtimeShouldFail = false;
  gameShouldFail = true;
  await submit();
  assert.equal(gameCount, 0);
  assert.equal(element('setup').hidden, false);
  assert.match(element('error').textContent, /Try again/);
  assert.equal(element('start').disabled, false);
  gameShouldFail = false;
  const firstStart = submit();
  assert.equal(gameCount, 0);
  assert.equal(element('start').disabled, true);
  assert.match(element('load-status').textContent, /Preparing the game/);
  await Promise.all([firstStart, submit()]);
  assert.equal(runtimeImports, 3);
  assert.equal(gameCount, 1); assert.equal(readyScene.activeFlight, true); assert.equal(inputEnabled, true);
  assert.equal(element('start').disabled, false);
  assert.equal(element('load-status').textContent, '');
  assert.match(element('flight-status').textContent, /Very Easy.*Natural 1/);
  const oldX = readyScene.flight.x;
  tick(readyScene, 16);
  assert.ok(readyScene.flight.x > oldX); assert.ok(readyScene.flight.elapsed > 0);
  const beforeInterruption = JSON.stringify(readyScene.flight);
  tick(readyScene, 251);
  assert.equal(JSON.stringify(readyScene.flight), beforeInterruption);
  assert.equal(element('pause-overlay').hidden, false);
  assert.equal(inputEnabled, false);
  assert.equal(element('pause-reason').textContent, 'Play paused after an interruption. Resume when ready.');
  element('resume').listeners.get('click')();
  readyScene.game.loop.rawDelta = 5000; readyScene.update(0, 16);
  assert.equal(JSON.stringify(readyScene.flight), beforeInterruption);
  assert.equal(element('pause-reason').textContent, 'Your timer is stopped.');

  element('pause').listeners.get('click')();
  const elapsed = readyScene.flight.elapsed; tick(readyScene, 16);
  assert.equal(readyScene.flight.elapsed, elapsed); assert.equal(inputEnabled, false);
  element('resume').listeners.get('click')(); tick(readyScene, 16);
  assert.ok(readyScene.flight.elapsed > elapsed);
  element('abandon').listeners.get('click')();
  element('role').value = 'Gunner'; await submit();
  assert.equal(gameCount, 1); assert.equal(readyScene.gunner.elapsed, 0);
  assert.equal(inputEnabled, false); assert.equal(gunnerInputEnabled, true);
  tick(readyScene, 16); assert.ok(readyScene.gunner.elapsed > 0);
  assert.match(element('flight-status').textContent, /Very Easy.*overheated gun/);
  element('abandon').listeners.get('click')();
  element('role').value = 'Bomber'; await submit();
  assert.equal(gameCount, 1); assert.equal(bomberInputEnabled, true);
  tick(readyScene, 16); assert.ok(readyScene.bomber.elapsed > 0);
  assert.equal(readyScene.bomber.minesPlaced, 1);
  assert.equal(readyScene.bomber.x, rules.automaticShipX(readyScene.bomber.elapsed));
  assert.equal(readyScene.bomber.mines[0].x, 240);
  assert.equal(readyScene.bomber.mines[0].y, 105 + 34 + 8);
  assert.match(element('play-help').textContent, /Tap\/drag-release aft/);
  element('pause').listeners.get('click')();
  const pausedBomber = JSON.stringify(readyScene.bomber);
  tick(readyScene, 50);
  assert.equal(JSON.stringify(readyScene.bomber), pausedBomber);
  assert.equal(bomberInputEnabled, false);
  element('resume').listeners.get('click')();
  assert.equal(bomberInputEnabled, true);
  assert.match(element('flight-status').textContent, /Very Easy.*half-area mine blast target/);
  assert.equal(element('action').hidden, false);
  assert.equal(element('action-rail').hidden, false);
  assert.equal(scaleRefreshRailStates.at(-1), false);
  element('abandon').listeners.get('click')();
  element('role').listeners.get('change')();
  assert.equal(element('practice-launcher').hidden, false);
  const practice = () => element('practice-launcher').listeners.get('click')();
  const challenge = () => element('practice-start').listeners.get('click')();
  const hitPracticeTarget = () => {
    const { x, y } = rules.mineDropPosition(readyScene.bomber);
    readyScene.bomber.asteroids = [{ id: 90, x, y: y + 24, radius: 20, speed: 140 }];
    tick(readyScene, 50);
    assert.equal(readyScene.activeFlight, false);
    assert.equal(bomberInputEnabled, false);
    assert.equal(element('practice-result').hidden, false);
    assert.equal(element('results').hidden, true);
  };
  element('total').value = '';
  await practice();
  assert.equal(readyScene.bomber.practice, true);
  assert.equal(readyScene.config.naturalOne, false);
  assert.equal(element('flight-hud').hidden, true);
  assert.equal(element('practice-exit').hidden, false);
  tick(readyScene, 16);
  element('pause').listeners.get('click')();
  const pausedPractice = JSON.stringify(readyScene.bomber);
  tick(readyScene, 50);
  assert.equal(JSON.stringify(readyScene.bomber), pausedPractice);
  assert.equal(bomberInputEnabled, false);
  element('resume').listeners.get('click')();
  element('practice-exit').listeners.get('click')();
  assert.equal(element('setup').hidden, false);
  assert.equal(bomberInputEnabled, false);

  await practice();
  hitPracticeTarget();
  await element('practice-retry').listeners.get('click')();
  assert.deepEqual(readyScene.bomber, rules.createBomber(true));
  assert.equal(element('practice-result').hidden, true);
  hitPracticeTarget();
  await challenge();
  assert.equal(element('setup').hidden, false);
  assert.match(element('error').textContent, /whole-number check total/);
  assert.equal(element('total').value, '');

  element('total').value = '17';
  await practice();
  hitPracticeTarget();
  await challenge();
  assert.deepEqual(readyScene.bomber, rules.createBomber());
  assert.equal(readyScene.config.total, 17);
  assert.equal(readyScene.config.naturalOne, true);
  assert.equal(element('flight-hud').hidden, false);
  assert.equal(element('practice-result').hidden, true);
  assert.equal(element('practice-exit').hidden, true);
  assert.equal(element('pause').hidden, false);
  element('abandon').listeners.get('click')();
  element('role').value = 'Life Support'; element('role').listeners.get('change')();
  assert.match(element('controls-help').textContent, /Hearts routed to Shields.*overloads to Guns.*Packets route at the switch/);
  await submit();
  assert.equal(gameCount, 1); assert.equal(lifeSupportInputEnabled, true);
  assert.equal(element('routing-info').hidden, false);
  assert.match(element('routing-status').textContent, /Waiting for a packet.*Shields/);
  assert.equal(element('route-shields').attributes.get('aria-pressed'), 'true');
  readyScene.lifeSupport.spawnIn = 100;
  readyScene.lifeSupport.packets = [{id:1,x:240,y:404,speed:100,target:'Shields',kind:'power'}];
  tick(readyScene, 16); assert.equal(readyScene.lifeSupport.routed, 1);
  assert.match(element('routing-status').textContent, /Power → Shields.*Integrity 0/);
  readyScene.lifeSupport.packets = [{id:2,x:240,y:404,speed:100,target:'Guns',kind:'overload'}];
  tick(readyScene, 16);
  assert.match(element('routing-status').textContent, /misrouted to Shields.*Needed Guns.*Integrity -2/);
  assert.equal(element('routing-status').attributes.get('data-outcome'), 'incorrect');
  readyScene.lifeSupport.packets = [{id:3,x:240,y:404,speed:100,target:'Shields',kind:'heart'}];
  tick(readyScene, 16);
  assert.match(element('routing-status').textContent, /Heart → Shields.*Integrity \+1/);
  readyScene.lifeSupport.integrity = 5;
  readyScene.lifeSupport.packets = [{id:4,x:240,y:404,speed:100,target:'Shields',kind:'heart'}];
  tick(readyScene, 16);
  assert.match(element('routing-status').textContent, /Already full.*Integrity 0/);
  element('abandon').listeners.get('click')(); await submit();
  assert.match(element('routing-status').textContent, /Waiting for a packet.*Shields/);
  assert.match(element('flight-status').textContent, /Very Easy.*half hearts and extra overloads/);
  assert.equal(element('route-controls').hidden, false);
  assert.equal(element('health-label').textContent, 'INTEGRITY');
  element('abandon').listeners.get('click')();
  element('situation').value = 'Space Battle'; element('role').value = 'Gunner';
  element('situation').listeners.get('change')();
  assert.equal(element('role-gunner').disabled, false);
  assert.equal(element('role-bomber').disabled, false);
  assert.equal(element('role-life-support').disabled, false);
  assert.equal(element('role').value, 'Gunner');
  assert.match(element('controls-help').textContent, /Tap to shoot/);
  await submit();
  assert.equal(element('routing-info').hidden, true);
  assert.equal(spaceGunnerInputEnabled, true); assert.equal(gunnerInputEnabled, false);
  assert.equal(element('fire-action').textContent, 'Fire'); assert.equal(element('action').hidden, true);
  assert.equal(element('action-rail').hidden, false); assert.equal(scaleRefreshRailStates.at(-1), false);
  assert.equal(element('fuel-wrap').hidden, true);
  readyScene.spaceGunner.spawnIn = 100;
  tick(readyScene, 50); assert.equal(readyScene.spaceGunner.shots, 1);
  element('pause').listeners.get('click')();
  const frozenGunner = JSON.stringify(readyScene.spaceGunner);
  tick(readyScene, 50); assert.equal(JSON.stringify(readyScene.spaceGunner), frozenGunner);
  assert.equal(spaceGunnerInputEnabled, false);
  element('resume').listeners.get('click')(); assert.equal(spaceGunnerInputEnabled, true);
  windowListeners.get('blur')!(); assert.equal(spaceGunnerInputEnabled, false);
  element('resume').listeners.get('click')();
  readyScene.spaceGunner.hull = 0; readyScene.spaceGunner.finished = true; readyScene.spaceGunner.endReason = 'hull';
  readyScene.onSpaceGunnerStep(readyScene.spaceGunner);
  assert.equal(spaceGunnerInputEnabled, false); assert.equal(element('results').hidden, false);
  assert.match(element('summary').value, /Space Battle \/ Gunner/);
  assert.match(element('summary').value, /Projectiles intercepted: 0/);
  assert.match(element('summary').value, /Hull depleted/);
  element('again').listeners.get('click')(); await submit();
  assert.equal(readyScene.spaceGunner.shots, 0); assert.equal(readyScene.spaceGunner.hull, 3);
  readyScene.spaceGunner.elapsed = 60; readyScene.spaceGunner.finished = true; readyScene.spaceGunner.endReason = 'time';
  readyScene.onSpaceGunnerStep(readyScene.spaceGunner);
  assert.equal(element('outcome').textContent, 'Defense complete.');
  assert.match(element('summary').value, /Time: 60.0s/);
  assert.equal(spaceGunnerInputEnabled, false);
  element('abandon').listeners.get('click')(); element('role').value = 'Pilot';
  await submit();
  assert.equal(gameCount, 1); assert.equal(readyScene.situation, 'Space Battle');
  assert.equal(inputEnabled, true); assert.equal(gunnerInputEnabled, false);
  assert.equal(element('fuel-wrap').hidden, false);
  assert.equal(element('fuel').textContent, '18.0s');
  assert.equal(element('fuel-label').textContent, 'FUEL');
  tick(readyScene, 16); assert.ok(readyScene.spacePilot.elapsed > 0);
  assert.match(element('mode-label').textContent, /SPACE BATTLE \/ PILOT/);
  readyScene.spacePilot.fuel = 5.05;
  tick(readyScene, 50);
  assert.equal(element('fuel').textContent, '5.0s');
  assert.equal(element('fuel-label').textContent, 'LOW FUEL');
  assert.equal(element('fuel-label').attributes.get('data-notice'), 'low');
  readyScene.spacePilot.fuelCells = [{ id: 1, x: readyScene.spacePilot.x, y: readyScene.spacePilot.y, radius: 11, speed: 0, value: 8 }];
  tick(readyScene, 50);
  assert.equal(element('fuel-label').textContent, 'FUEL PICKUP');
  assert.equal(element('fuel-label').attributes.get('data-notice'), 'pickup');
  element('pause').listeners.get('click')();
  tick(readyScene, 50);
  assert.equal(readyScene.spacePilot.fuelPickupFlash, .6);
  assert.equal(element('fuel-label').textContent, 'FUEL PICKUP');
  element('resume').listeners.get('click')();
  for (let i = 0; i < 13; i++) tick(readyScene, 50);
  assert.equal(element('fuel-label').textContent, 'FUEL');
  Object.assign(readyScene.spacePilot, { fuel: 4, fuelPickupFlash: .05 });
  tick(readyScene, 50);
  assert.equal(element('fuel-label').textContent, 'LOW FUEL');
  element('abandon').listeners.get('click')();
  await submit();
  assert.equal(element('fuel').textContent, '18.0s');
  assert.equal(element('fuel-label').textContent, 'FUEL');
  readyScene.spacePilot.enemies = [{id:1,x:120,y:120,radius:16,speed:100,vx:10,shotIn:1}];
  readyScene.spacePilot.shots = [{x:130,y:150,vx:30,vy:100,radius:5}];
  readyScene.spacePilot.fuelCells = [{id:2,x:220,y:180,radius:11,speed:90,value:8}];
  readyScene.activeFlight = false;
  const beforePaint = JSON.stringify(readyScene.spacePilot);
  tick(readyScene, 16);
  assert.equal(JSON.stringify(readyScene.spacePilot), beforePaint);
  element('abandon').listeners.get('click')(); element('role').value = 'Bomber'; await submit();
  assert.equal(spaceBomberInputEnabled, true); assert.equal(inputEnabled, false);
  assert.equal(element('fire-action').hidden, true); assert.equal(element('action').hidden, false);
  assert.equal(element('fuel-wrap').hidden, true);
  tick(readyScene, 16); assert.ok(readyScene.spaceBomber.elapsed > 0);
  assert.equal(readyScene.spaceBomber.minesPlaced, 1);
  assert.match(element('mode-label').textContent, /SPACE BATTLE \/ BOMBER/);
  assert.match(element('play-help').textContent, /Automatic weaving/);
  assert.equal(readyScene.spaceBomber.x, rules.automaticShipX(readyScene.spaceBomber.elapsed));
  element('pause').listeners.get('click')();
  const pausedSpaceBomber = JSON.stringify(readyScene.spaceBomber);
  tick(readyScene, 50);
  assert.equal(JSON.stringify(readyScene.spaceBomber), pausedSpaceBomber);
  assert.equal(spaceBomberInputEnabled, false);
  element('resume').listeners.get('click')();
  assert.equal(spaceBomberInputEnabled, true);
  readyScene.spaceBomber.finished = true;
  readyScene.onSpaceBomberStep(readyScene.spaceBomber);
  assert.equal(element('results').hidden, false);
  assert.match(element('summary').value, /Space Battle \/ Bomber/);
  assert.match(element('summary').value, /Rating: \d+\/100 • Advisory band:/);
  assert.equal(element('final-score').textContent, String(rules.rateScore('space-bomber', rules.spaceBattleBomberScoreFor(readyScene.spaceBomber), false).rating));
  assert.match(element('rating-band').textContent, /Setback|Mixed|Success|Exceptional/);
  assert.match(element('raw-points').textContent, /raw points/);
  assert.equal(element('summary').style.height, '260px');
  element('summary').scrollHeight = 310;
  windowListeners.get('resize')!();
  assert.equal(element('summary').style.height, '310px');
  await element('copy').listeners.get('click')();
  assert.equal(copiedText, element('summary').value);
  copyShouldFail = true;
  await element('copy').listeners.get('click')();
  assert.equal(element('summary').selected, true);
  assert.match(element('copy-status').textContent, /Copy it manually/);
  element('again').listeners.get('click')();
  element('role').value = 'Life Support'; await submit();
  assert.equal(spaceLifeInputEnabled, true);
  assert.equal(element('platform-controls').hidden, false);
  assert.equal(element('route-controls').hidden, true);
  assert.equal(element('health-label').textContent, 'INTEGRITY');
  readyScene.spaceLife.fireIn = readyScene.spaceLife.iconIn = 100;
  readyScene.spaceLife.fires = [{ id: 1, x: 150, y: 520, kind: 'electrical', remaining: 8, sparkIn: 100 }];
  tick(readyScene, 16);
  assert.equal(readyScene.spaceLife.electricalRepaired, 0);
  assert.ok(readyScene.spaceLife.fires[0].repairProgress > 0);
  const partial = JSON.stringify(readyScene.spaceLife);
  element('pause').listeners.get('click')(); tick(readyScene, 50);
  assert.equal(JSON.stringify(readyScene.spaceLife), partial);
  element('resume').listeners.get('click')();
  for (let i = 0; i < 30; i++) tick(readyScene, 50);
  assert.equal(readyScene.spaceLife.electricalRepaired, 1);
  readyScene.spaceLife.sparks = [{ id: 5, x: 260, y: 506, vx: -165, remaining: 3 }];
  readyScene.spaceLife.fires = [{ id: 6, x: 395, y: 520, kind: 'electrical', remaining: 6, sparkIn: .4 },
    { id: 7, x: 85, y: 520, kind: 'ordinary', remaining: 6, arming: .3 }];
  element('pause').listeners.get('click')();
  const pausedSpaceLife = JSON.stringify(readyScene.spaceLife);
  tick(readyScene, 50);
  assert.equal(JSON.stringify(readyScene.spaceLife), pausedSpaceLife);
  assert.equal(spaceLifeInputEnabled, false);
  element('resume').listeners.get('click')();
  assert.equal(spaceLifeInputEnabled, true);
  readyScene.spaceLife.integrity = 0;
  readyScene.spaceLife.finished = true;
  readyScene.onSpaceLifeStep(readyScene.spaceLife);
  assert.equal(spaceLifeInputEnabled, false);
  assert.match(element('summary').value, /Space Battle \/ Life Support/);
  assert.match(element('summary').value, /Electrical repairs: 1/);
  for (const role of ['Pilot','Gunner','Bomber','Life Support']) {
    element('again').listeners.get('click')(); element('situation').value='Boarding Party'; element('role').value=role;
    element('situation').listeners.get('change')();
    if (role === 'Pilot') {
      assert.equal(element('pilot-renderer').value, '3d');
      element('pilot-renderer').value = 'classic';
    }
    await submit();
    assert.equal(readyScene.situation,'Boarding Party');
    if (role === 'Pilot') {
      assert.equal(inputEnabled, true);
      assert.equal(readyScene.boardingPilot.rings.length, 20);
      assert.match(element('play-help').textContent, /dodge missiles or probes/);
      readyScene.boardingPilot.endReason = 'hull';
      readyScene.boardingPilot.hull = 0;
      readyScene.boardingPilot.misses = 3;
      readyScene.onBoardingPilotStep(readyScene.boardingPilot);
      assert.equal(inputEnabled, false);
      assert.match(element('summary').value, /Misses: 3 •/);
      continue;
    }
    assert.equal(readyScene.boarding.role,role);
    assert.equal(spaceGunnerInputEnabled,role==='Gunner'||role==='Life Support');
    assert.equal(spaceBomberInputEnabled,role==='Bomber');assert.equal(inputEnabled,role==='Pilot');
    readyScene.boarding.crosshairX=123;readyScene.boarding.aimDistance=42;
    tick(readyScene,100);element('pause').listeners.get('click')();
    const before=JSON.stringify(readyScene.boarding), aim=readyScene.boarding.crosshairX, range=readyScene.boarding.aimDistance;tick(readyScene,200);
    assert.equal(JSON.stringify(readyScene.boarding),before);
    assert.equal(spaceGunnerInputEnabled,false);assert.equal(spaceBomberInputEnabled,false);
    element('resume').listeners.get('click')();assert.equal(readyScene.boarding.crosshairX,aim);assert.equal(readyScene.boarding.aimDistance,range);
    const boarding = readyScene.boarding;
    if (role === 'Gunner') {
      boarding.elapsed = 12;
      boarding.carrier.hp = 1;
      boarding.carrierDamage = 35;
      boarding.cooldown = 0;
      const aim = rules.boardingTurretPose(boarding.carrier);
      rules.stepBoarding(boarding, { total: 17, naturalOne: true },
        { x: 0, y: 0, firing: true, aimX: aim.x, aimY: aim.y }, .05);
    } else {
      boarding.finished = true;
      boarding.endReason = 'time';
    }
    readyScene.onBoardingStep(boarding);
    assert.match(element('summary').value, /Boarding Party/);
    assert.ok(element('summary').value.includes(role));
    assert.equal(spaceGunnerInputEnabled, false);
    assert.equal(spaceBomberInputEnabled, false);
    if (role === 'Gunner') {
      assert.equal(element('outcome').textContent, 'Victory — carrier destroyed');
      assert.match(element('raw-points').textContent, /1820 raw points · Victory bonus \+740 points/);
      copyShouldFail = false;
      await element('copy').listeners.get('click')();
      assert.equal(copiedText, element('summary').value);
      assert.match(copiedText, /Victory bonus: \+740 points/);
      element('again').listeners.get('click')();
      await submit();
      assert.equal(readyScene.boarding.endReason, null);
      assert.equal(readyScene.boarding.elapsed, 0);
      assert.equal(readyScene.boarding.carrier.hp, 36);
      assert.equal(rules.boardingVictoryBonus(readyScene.boarding), 0);
      element('abandon').listeners.get('click')();
    } else {
      assert.doesNotMatch(element('raw-points').textContent, /Victory/);
    }
  }

});

test('a deferred launch stays paused after switching away until explicit resume', async () => {
  function startup(spaceGunner = false) {
    const elements = new Map<string, any>();
    const windowListeners = new Map<string, Function>();
    const documentListeners = new Map<string, Function>();
    let hidden = false;
    let failImport = false;
    let inputEnabled = false;
    let spaceGunnerInputEnabled = false;
    let scene: any;
    const graphics: any = new Proxy({}, { get: () => () => graphics });
    function element(id: string): any {
      if (!elements.has(id)) elements.set(id, { hidden: false, value: '', checked: false,
        textContent: '', listeners: new Map(), attributes: new Map(), focus() {}, replaceChildren() {},
        getBoundingClientRect: () => ({ width: 480, height: 560 }),
        setAttribute(name: string, value: string) { this.attributes.set(name, value); },
        addEventListener(type: string, listener: Function) { this.listeners.set(type, listener); },
      });
      return elements.get(id);
    }
    class Scene {}
    class Game {
      loop = { rawDelta: 16 };
      scale = { getParentBounds() {}, refresh() {} };
      constructor(config: any) {
        scene = config.scene[0];
        scene.game = this;
        scene.add = { graphics: () => graphics };
        scene.events = {};
        // Phaser boot is deliberately delayed until the test calls scene.create().
      }
    }
    const phaser = { Scene, Game, CANVAS: 1, Scale: { FIT: 1, CENTER_BOTH: 1 } };
    function load(path: string, modules: Record<string, any>, globals = {}) {
      const exports: any = {};
      const js = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      }).outputText;
      runInNewContext(js, { exports, require: (name: string) => {
        assert.ok(name in modules, `Unexpected import: ${name}`);
        return name === './game/input' ? inputModule(modules[name]) : modules[name];
      }, console: { error() {} }, ...globals });
      return exports;
    }
    const sceneExports = load('../src/game/scene.ts', { phaser, './rules': rules, './boarding-aft-view': aftView });
    const idleInput = () => ({ read: () => ({}), enable() {}, reset() {} });
    load('../src/main.ts', { './style.css': {}, './bomber.css': {}, './site-navigation': navigation, './rooms/flight': roomFlight, './game/rules': rules,
      get './game/runtime'() {
        if (failImport) throw new Error('offline');
        return { Phaser: phaser, FlightScene: sceneExports.FlightScene };
      },
      './game/input': {
        createInput: () => ({ read: () => ({ x: 0, y: 0 }), enable: (value: boolean) => inputEnabled = value }),
        createSpaceGunnerInput: () => ({ read: () => ({ x: 0, y: 0, firing: false }), enable: (v: boolean) => spaceGunnerInputEnabled = v }), createGunnerInput: idleInput, createBomberInput: idleInput,
        createSpaceBomberInput: idleInput, createLifeSupportInput: idleInput, createSpaceLifeInput: idleInput,
      },
    }, {
      document: { querySelector: () => element('app'), getElementById: element,
        addEventListener: (type: string, listener: Function) => documentListeners.set(type, listener),
        get hidden() { return hidden; },
      },
      window: { addEventListener: (type: string, listener: Function) => windowListeners.set(type, listener) },
      navigator: {},
    });
    element('total').value = '17'; element('role').value = spaceGunner ? 'Gunner' : 'Pilot'; element('situation').value = spaceGunner ? 'Space Battle' : 'Asteroid Field';
    return {
      element, windowListeners, documentListeners, get scene() { return scene; },
      get inputEnabled() { return spaceGunner ? spaceGunnerInputEnabled : inputEnabled; },
      setHidden(value: boolean) { hidden = value; },
      setFailImport(value: boolean) { failImport = value; },
      submit: () => element('flight-form').listeners.get('submit')({ preventDefault() {} }),
    };
  }

  for (const spaceGunner of [false, true]) for (const awayDuring of ['import', 'boot', 'visibility', 'hidden-at-ready']) {
    const page = startup(spaceGunner);
    const submission = page.submit();
    if (awayDuring === 'import') page.windowListeners.get('blur')!();
    await submission;
    assert.ok(page.scene, 'Phaser Game constructed before delayed scene readiness');
    if (awayDuring === 'boot') page.windowListeners.get('blur')!();
    if (awayDuring === 'visibility') {
      page.setHidden(true);
      page.documentListeners.get('visibilitychange')!();
      page.setHidden(false);
    }
    // Return before readiness for latched cases, or remain hidden to check readiness itself.
    page.setHidden(awayDuring === 'hidden-at-ready');
    page.scene.create();
    assert.equal(page.scene.activeFlight, false, awayDuring);
    assert.equal(page.inputEnabled, false, awayDuring);
    assert.equal(page.element('pause-overlay').hidden, false, awayDuring);
    tick(page.scene, 16);
    assert.equal((spaceGunner ? page.scene.spaceGunner : page.scene.flight).elapsed, 0, awayDuring);
    page.setHidden(false);
    page.element('resume').listeners.get('click')();
    assert.equal(page.scene.activeFlight, true, awayDuring);
    assert.equal(page.inputEnabled, true, awayDuring);
    tick(page.scene, 16);
    assert.ok((spaceGunner ? page.scene.spaceGunner : page.scene.flight).elapsed > 0, awayDuring);
  }

  const foreground = startup();
  await foreground.submit();
  foreground.scene.create();
  assert.equal(foreground.scene.activeFlight, true);
  assert.equal(foreground.element('pause-overlay').hidden, true);

  const afterFailure = startup();
  afterFailure.setFailImport(true);
  const failed = afterFailure.submit();
  afterFailure.windowListeners.get('blur')!();
  await failed;
  afterFailure.setFailImport(false);
  await afterFailure.submit();
  afterFailure.scene.create();
  assert.equal(afterFailure.scene.activeFlight, true);
  assert.equal(afterFailure.element('pause-overlay').hidden, true);
});
