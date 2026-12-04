export type Difficulty = 'Hard' | 'Medium' | 'Easy' | 'Very Easy';
export type Role = 'Pilot' | 'Gunner' | 'Bomber' | 'Life Support';
export type Situation = 'Asteroid Field' | 'Space Battle' | 'Boarding Party';
export interface FlightConfig { total: number; naturalOne: boolean }
export type ScoreMode = 'asteroid-pilot' | 'asteroid-gunner' | 'asteroid-bomber' |
  'asteroid-life-support' | 'space-pilot' | 'space-bomber' | 'space-life-support' | 'space-gunner' |
  'boarding-pilot' | 'boarding-gunner' | 'boarding-bomber' | 'boarding-life-support';
export type ResultBand = 'Setback' | 'Mixed' | 'Success' | 'Exceptional';
export const SCORING_VERSION = '0.7';
/** Provisional mode anchors. Space Battle values include owner playtest adjustments; see docs/scoring-calibration.md. */
export const SCORE_ANCHORS: Record<ScoreMode, { low: number; high: number }> = {
  'asteroid-pilot': { low: 66, high: 700 },
  'asteroid-gunner': { low: 25, high: 7200 },
  'asteroid-bomber': { low: 71, high: 3060 },
  'asteroid-life-support': { low: 150, high: 7800 },
  'space-pilot': { low: 63, high: 1000 },
  'space-bomber': { low: 64, high: 3300 },
  'space-life-support': { low: 130, high: 1350 },
  'space-gunner': { low: 37, high: 5000 },
  'boarding-pilot': { low: 0, high: 1650 },
  'boarding-gunner': { low: 46, high: 3220 },
  'boarding-bomber': { low: 46, high: 1454 },
  'boarding-life-support': { low: 61, high: 4900 },
};
export interface RatedResult { rating: number; band: ResultBand; capped: boolean }
/** Check total and Natural 1 already affect gameplay; neither is reapplied here. */
export function rateScore(mode: ScoreMode, rawPoints: number, failed: boolean): RatedResult {
  const { low, high } = SCORE_ANCHORS[mode];
  if (!Number.isFinite(rawPoints) || high <= low) throw new Error('Invalid scoring input or anchors.');
  const rating = Math.max(0, Math.min(100, Math.round((rawPoints - low) * 100 / (high - low))));
  const earnedBand: ResultBand = rating < 25 ? 'Setback' : rating < 50 ? 'Mixed'
    : rating < 75 ? 'Success' : 'Exceptional';
  const capped = failed && earnedBand === 'Exceptional';
  return { rating, band: capped ? 'Success' : earnedBand, capped };
}
export function ratingReportText(mode: ScoreMode, rawPoints: number, failed: boolean): string {
  const { rating, band, capped } = rateScore(mode, rawPoints, failed);
  const version = mode === 'boarding-pilot' ? '0.8'
    : mode === 'boarding-gunner' || mode === 'boarding-bomber' ? '0.9' : SCORING_VERSION;
  return `Rating: ${rating}/100 • Advisory band: ${band}${capped ? ` (capped at Success after ${mode === 'boarding-pilot' ? 'course failure' : 'system failure'})` : ''} • Provisional v${version}`;
}
export const WIDTH = 480;
export const HEIGHT = 560;
export const DURATION = 60;
export const PILOT_RADIUS = 12;
export const SIDE_WARNING_SECONDS = 1.1;
// Initial playtest values, not GM-approved balance.
export const ENGINE_MULTIPLIER = 0.6;
export const TUNING: Record<Difficulty, { speed: number; spawnEvery: number; pilotSpeed: number; sideChance: number; drift: number }> = {
  Hard: { speed: 235, spawnEvery: 0.28, pilotSpeed: 220, sideChance: 0.45, drift: 0.85 },
  Medium: { speed: 190, spawnEvery: 0.40, pilotSpeed: 235, sideChance: 0.32, drift: 0.65 },
  Easy: { speed: 150, spawnEvery: 0.56, pilotSpeed: 250, sideChance: 0.20, drift: 0.45 },
  'Very Easy': { speed: 115, spawnEvery: 0.74, pilotSpeed: 260, sideChance: 0.10, drift: 0.25 },
};
export function parseTotal(value: string): number | null {
  if (!/^[+-]?\d+$/.test(value.trim())) return null;
  const total = Number(value);
  return Number.isSafeInteger(total) ? total : null;
}
export function difficultyFor(total: number): Difficulty {
  if (!Number.isSafeInteger(total)) throw new Error('Enter a whole-number check total.');
  return total <= 5 ? 'Hard' : total <= 10 ? 'Medium' : total <= 15 ? 'Easy' : 'Very Easy';
}
export function flightSpeed(config: FlightConfig): number {
  return TUNING[difficultyFor(config.total)].pilotSpeed * (config.naturalOne ? ENGINE_MULTIPLIER : 1);
}
export interface Asteroid {
  x: number; y: number; radius: number; speed: number; vx?: number;
  rotation?: number; spin?: number; side?: 'left' | 'right';
}
export interface FlightState {
  x: number; y: number; elapsed: number; hull: number; hits: number;
  invulnerable: number; spawnIn: number; asteroids: Asteroid[]; finished: boolean;
}
export function createFlight(): FlightState {
  return { x: WIDTH / 2, y: HEIGHT - 85, elapsed: 0, hull: 3, hits: 0,
    invulnerable: 0, spawnIn: 0.5, asteroids: [], finished: false };
}
export function stepFlight(s: FlightState, config: FlightConfig, input: { x: number; y: number }, dt: number, random: () => number = Math.random): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  const tuning = TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.invulnerable = Math.max(0, s.invulnerable - dt);
  const magnitude = Math.max(1, Math.hypot(input.x, input.y));
  s.x = Math.max(18, Math.min(WIDTH - 18, s.x + input.x / magnitude * flightSpeed(config) * dt));
  s.y = Math.max(22, Math.min(HEIGHT - 22, s.y + input.y / magnitude * flightSpeed(config) * dt));
  s.spawnIn -= dt;
  while (s.spawnIn <= 0) {
    const radius = 15 + random() * 16;
    const speed = tuning.speed * (0.8 + random() * 0.4);
    const side = random() < tuning.sideChance;
    const left = random() < 0.5;
    const topX = radius + random() * (WIDTH - radius * 2);
    const y = side ? 35 + random() * (HEIGHT - 150) : -40;
    const vx = side ? (left ? 1 : -1) * speed * 0.85 : (WIDTH / 2 - topX) / (WIDTH / 2) * speed * tuning.drift;
    // Side rocks wait off-screen for a fixed warning window; top rocks fan inward.
    const x = side
      ? (left ? -radius - Math.abs(vx) * SIDE_WARNING_SECONDS : WIDTH + radius + Math.abs(vx) * SIDE_WARNING_SECONDS)
      : topX;
    s.asteroids.push({ x, y, radius, speed: side ? speed * 0.35 : speed, vx,
      rotation: random() * Math.PI * 2, spin: (random() - 0.5) * 1.5,
      side: side ? (left ? 'left' : 'right') : undefined });
    s.spawnIn += tuning.spawnEvery;
  }
  for (const a of s.asteroids) {
    a.y += a.speed * dt;
    a.x += (a.vx ?? 0) * dt;
    a.rotation = (a.rotation ?? 0) + (a.spin ?? 0) * dt;
    if (!s.invulnerable && Math.hypot(a.x - s.x, a.y - s.y) < a.radius + PILOT_RADIUS) {
      s.hits++; s.hull--; s.invulnerable = 1.25;
    }
  }
  s.asteroids = s.asteroids.filter(a => a.y < HEIGHT + 50 && (
    a.side === 'left' ? a.x < WIDTH + a.radius + 20
      : a.side === 'right' ? a.x > -a.radius - 20
        : a.x > -60 && a.x < WIDTH + 60
  ));
  s.finished = s.hull <= 0 || s.elapsed >= DURATION;
}
export function scoreFor(s: FlightState): number {
  return Math.round(s.elapsed * 10) + s.hull * 100;
}
export function resultText(config: FlightConfig, s: FlightState): string {
  return [ 'Galaxy Grown — Asteroid Field / Pilot',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — overloaded engine (60% movement speed)' : 'No'}`,
    `Score: ${scoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Hits: ${s.hits} • Hull: ${s.hull}/3`,
    ratingReportText('asteroid-pilot', scoreFor(s), s.hull <= 0),
    s.hull > 0 ? 'Course complete' : 'Hull depleted',
    'GM determines campaign outcome.' ].join('\n');
}

export interface GunnerTuning {
  speed: number;
  spawnEvery: number;
  fireEvery: number;
  armoredChance: number;
  drift: number;
}

// Initial playtest values, not GM-approved balance.
export const GUNNER_TUNING: Record<Difficulty, GunnerTuning> = {
  Hard: { speed: 190, spawnEvery: 0.55, fireEvery: 0.42, armoredChance: 0.30, drift: 0.42 },
  Medium: { speed: 160, spawnEvery: 0.72, fireEvery: 0.36, armoredChance: 0.18, drift: 0.34 },
  Easy: { speed: 135, spawnEvery: 0.90, fireEvery: 0.32, armoredChance: 0.10, drift: 0.26 },
  'Very Easy': { speed: 110, spawnEvery: 1.10, fireEvery: 0.28, armoredChance: 0, drift: 0.18 },
};
export const GUNNER_DEFENSE_LINE = HEIGHT - 68;
export const OVERHEAT_MULTIPLIER = 2;

export interface GunnerAsteroid extends Asteroid {
  hp: number;
  maxHp: number;
  id: number;
}
export interface GunnerInput {
  aimX?: number;
  aimY?: number;
  firing: boolean;
}
// Provisional cosmetic timing; does not participate in damage, targeting or scoring.
export const GUNNER_SHOT_FEEDBACK_SECONDS = 0.18;
export interface GunnerShotFeedback {
  outcome: 'miss' | 'armor-hit' | 'destroyed' | 'intercepted';
  x: number;
  y: number;
  radius: number;
  remaining: number;
}

/** Nearest eligible center wins; exact ties retain the first asteroid in array order. */
export function gunnerTargetAt(asteroids: readonly GunnerAsteroid[], x: number, y: number): GunnerAsteroid | undefined {
  let target: GunnerAsteroid | undefined;
  let targetDistance = Infinity;
  for (const asteroid of asteroids) {
    const distance = Math.hypot(asteroid.x - x, asteroid.y - y);
    if (distance <= asteroid.radius + 7 && distance < targetDistance) {
      target = asteroid;
      targetDistance = distance;
    }
  }
  return target;
}

export interface GunnerState {
  crosshairX: number;
  crosshairY: number;
  elapsed: number;
  hull: number;
  impacts: number;
  destroyed: number;
  shots: number;
  cooldown: number;
  spawnIn: number;
  asteroids: GunnerAsteroid[];
  finished: boolean;
  nextId: number;
  beamTime: number;
  beamX: number;
  beamY: number;
  impactFlash: number;
  shotFeedback: GunnerShotFeedback | null;
}

export function createGunner(): GunnerState {
  return {
    crosshairX: WIDTH / 2, crosshairY: HEIGHT / 2, elapsed: 0, hull: 3,
    impacts: 0, destroyed: 0, shots: 0, cooldown: 0, spawnIn: 0.7,
    asteroids: [], finished: false, nextId: 1, beamTime: 0,
    beamX: WIDTH / 2, beamY: HEIGHT / 2, impactFlash: 0, shotFeedback: null,
  };
}

export function gunnerFireEvery(config: FlightConfig): number {
  const normal = GUNNER_TUNING[difficultyFor(config.total)].fireEvery;
  return normal * (config.naturalOne ? OVERHEAT_MULTIPLIER : 1);
}

export function stepGunner(
  s: GunnerState,
  config: FlightConfig,
  input: GunnerInput,
  dt: number,
  random: () => number = Math.random,
): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  const tuning = GUNNER_TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.beamTime = Math.max(0, s.beamTime - dt);
  s.impactFlash = Math.max(0, s.impactFlash - dt);
  if (s.shotFeedback) {
    s.shotFeedback.remaining = Math.max(0, s.shotFeedback.remaining - dt);
    if (s.shotFeedback.remaining <= 0) s.shotFeedback = null;
  }

  if (input.aimX !== undefined && input.aimY !== undefined) {
    s.crosshairX = Math.max(12, Math.min(WIDTH - 12, input.aimX));
    s.crosshairY = Math.max(18, Math.min(GUNNER_DEFENSE_LINE - 8, input.aimY));
  }

  if (input.firing && s.cooldown <= 0) {
    s.shots++;
    s.cooldown = gunnerFireEvery(config);
    s.beamTime = 0.09;
    s.beamX = s.crosshairX;
    s.beamY = s.crosshairY;
    const target = gunnerTargetAt(s.asteroids, s.crosshairX, s.crosshairY);
    s.shotFeedback = {
      outcome: target ? target.hp > 1 ? 'armor-hit' : 'destroyed' : 'miss',
      x: target?.x ?? s.beamX, y: target?.y ?? s.beamY, radius: target?.radius ?? 0,
      remaining: GUNNER_SHOT_FEEDBACK_SECONDS,
    };
    if (target) {
      target.hp--;
      if (target.hp <= 0) {
        s.asteroids = s.asteroids.filter(asteroid => asteroid.id !== target!.id);
        s.destroyed++;
      }
    }
  }

  s.spawnIn -= dt;
  while (s.spawnIn <= 0) {
    const radius = 15 + random() * 12;
    const speed = tuning.speed * (0.85 + random() * 0.3);
    const x = radius + random() * (WIDTH - radius * 2);
    const armored = random() < tuning.armoredChance;
    const vx = (random() - 0.5) * speed * tuning.drift;
    s.asteroids.push({
      id: s.nextId++, x, y: -radius - 4, radius, speed, vx,
      hp: armored ? 2 : 1, maxHp: armored ? 2 : 1,
      rotation: random() * Math.PI * 2, spin: (random() - 0.5) * 1.5,
    });
    s.spawnIn += tuning.spawnEvery;
  }

  for (const asteroid of s.asteroids) {
    asteroid.y += asteroid.speed * dt;
    asteroid.x += (asteroid.vx ?? 0) * dt;
    asteroid.rotation = (asteroid.rotation ?? 0) + (asteroid.spin ?? 0) * dt;
    if (asteroid.x < asteroid.radius || asteroid.x > WIDTH - asteroid.radius) {
      asteroid.x = Math.max(asteroid.radius, Math.min(WIDTH - asteroid.radius, asteroid.x));
      asteroid.vx = -(asteroid.vx ?? 0);
    }
  }
  const impacts = s.asteroids.filter(asteroid => asteroid.y + asteroid.radius >= GUNNER_DEFENSE_LINE);
  if (impacts.length) {
    s.impacts += impacts.length;
    s.hull = Math.max(0, s.hull - impacts.length);
    s.impactFlash = 0.18;
    const impacted = new Set(impacts.map(asteroid => asteroid.id));
    s.asteroids = s.asteroids.filter(asteroid => !impacted.has(asteroid.id));
  }
  s.finished = s.hull <= 0 || s.elapsed >= DURATION;
}

export function gunnerScoreFor(s: GunnerState): number {
  return s.destroyed * 100 + Math.round(s.elapsed * 5) + s.hull * 100;
}

export function gunnerResultText(config: FlightConfig, s: GunnerState): string {
  return [
    'Galaxy Grown — Asteroid Field / Gunner',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — overheated gun (half normal fire rate)' : 'No'}`,
    `Score: ${gunnerScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Destroyed: ${s.destroyed} • Shots: ${s.shots}`,
    ratingReportText('asteroid-gunner', gunnerScoreFor(s), s.hull <= 0),
    `Hull: ${s.hull}/3 • Ship impacts: ${s.impacts}`,
    s.hull > 0 ? 'Field cleared' : 'Hull depleted',
    'GM determines campaign outcome.',
  ].join('\n');
}

export interface BomberTuning {
  speed: number;
  spawnEvery: number;
  drift: number;
}

// Initial playtest values, not GM-approved balance.
export const BOMBER_TUNING: Record<Difficulty, BomberTuning> = {
  Hard: { speed: 200, spawnEvery: 0.58, drift: 0.58 },
  Medium: { speed: 170, spawnEvery: 0.74, drift: 0.48 },
  Easy: { speed: 140, spawnEvery: 0.92, drift: 0.38 },
  'Very Easy': { speed: 115, spawnEvery: 1.12, drift: 0.28 },
};
export const BOMBER_BLAST_RADIUS = 66;
export const BOMBER_IMPAIRMENT_SCALE = Math.SQRT1_2;
export const BOMBER_MINE_COOLDOWN = 0.65;
export const BOMBER_MINE_LIFETIME = 5;
export const BOMBER_PLAYER_RADIUS = 13;
export const BOMBER_COLLISION_GRACE = 1.25;

export interface BomberAsteroid extends Asteroid { id: number }
export interface Mine {
  id: number;
  x: number;
  y: number;
  blastRadius: number;
  armIn: number;
  expiresIn: number;
}
export interface Explosion {
  x: number;
  y: number;
  radius: number;
  remaining: number;
}
/** Same one-attempt aft launcher contract in both Bomber modes. */
export type BomberInput = SpaceBattleBomberInput;
export interface BomberState {
  practice: boolean;
  x: number;
  y: number;
  aimAngle: number;
  aimDistance: number;
  elapsed: number;
  hull: number;
  impacts: number;
  destroyed: number;
  minesPlaced: number;
  invulnerable: number;
  cooldown: number;
  spawnIn: number;
  asteroids: BomberAsteroid[];
  mines: SpaceBomberMine[];
  explosions: Explosion[];
  finished: boolean;
  nextId: number;
  impactFlash: number;
}

/** A predictable flight course independent of targeting, difficulty, or impairment.
 * Scrolling scenery supplies forward travel; a broad sweep makes autopilot visible.
 * Provisional playtest values: 120px amplitude and an 8-second full cycle.
 */
export function automaticShipX(elapsed: number): number {
  return WIDTH / 2 + Math.sin(elapsed * Math.PI / 4) * 120;
}

export const MINE_DROP_OFFSET = 34;
export function mineDropPosition(ship: { x: number; y: number }) {
  return { x: ship.x, y: ship.y + MINE_DROP_OFFSET };
}
export function bomberBlastRadius(config: FlightConfig): number {
  return BOMBER_BLAST_RADIUS * (config.naturalOne ? BOMBER_IMPAIRMENT_SCALE : 1);
}

export function createBomber(practice = false): BomberState {
  return {
    practice,
    x: WIDTH / 2, y: 105, aimAngle: Math.PI / 2, aimDistance: SPACE_BOMBER_LAUNCH_DISTANCE, elapsed: 0, hull: 3, impacts: 0, destroyed: 0,
    minesPlaced: 0, invulnerable: 0, cooldown: 0, spawnIn: 0.8, asteroids: [], mines: [],
    explosions: [], finished: false, nextId: 1, impactFlash: 0,
  };
}

export function stepBomber(
  s: BomberState,
  config: FlightConfig,
  input: BomberInput,
  dt: number,
  random: () => number = Math.random,
): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, s.practice ? Infinity : DURATION - s.elapsed);
  if (dt <= 0) return;
  const oldShipX = s.x, oldGrace = s.invulnerable;
  const tuning = BOMBER_TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.invulnerable = Math.max(0, s.invulnerable - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.impactFlash = Math.max(0, s.impactFlash - dt);
  for (const explosion of s.explosions) explosion.remaining -= dt;
  s.explosions = s.explosions.filter(explosion => explosion.remaining > 0);

  const launched = prepareAftMine(s, input, dt, s.cooldown <= 0, bomberBlastRadius(config), BOMBER_MINE_LIFETIME);
  if (launched) {
    s.mines.push(launched); s.minesPlaced++; s.cooldown = BOMBER_MINE_COOLDOWN;
  }
  s.x = automaticShipX(s.elapsed);

  if (s.practice) {
    if (!s.asteroids.length) {
      s.spawnIn -= dt;
      if (s.spawnIn <= 0) {
        const radius = 20;
        const speed = BOMBER_TUNING.Easy.speed;
        const y = HEIGHT + radius + 4;
        const landingY = mineDropPosition(s).y + SPACE_BOMBER_LAUNCH_DISTANCE;
        const interceptTime = s.elapsed - dt + (y - landingY) / speed;
        s.asteroids.push({ id: s.nextId++, x: automaticShipX(interceptTime), y, radius, speed, spin: 0.5 });
        s.spawnIn = 0.8;
        s.hull = 3;
      }
    }
  } else {
    s.spawnIn -= dt;
    while (s.spawnIn <= 0) {
      const radius = 14 + random() * 12;
      const x = radius + random() * (WIDTH - radius * 2);
      const speed = tuning.speed * (0.85 + random() * 0.3);
      const vx = (s.x - x) / WIDTH * speed * tuning.drift;
      s.asteroids.push({
        id: s.nextId++, x, y: HEIGHT + radius + 4, radius, speed, vx,
        rotation: random() * Math.PI * 2, spin: (random() - 0.5) * 1.5,
      });
      s.spawnIn += tuning.spawnEvery;
    }
  }

  const paths = new Map(s.asteroids.map(asteroid => [asteroid.id, { x: asteroid.x, y: asteroid.y }]));
  for (const asteroid of s.asteroids) {
    asteroid.x += (asteroid.vx ?? 0) * dt;
    asteroid.y -= asteroid.speed * dt;
    asteroid.rotation = (asteroid.rotation ?? 0) + (asteroid.spin ?? 0) * dt;
    if (asteroid.x < asteroid.radius || asteroid.x > WIDTH - asteroid.radius) {
      asteroid.x = Math.max(asteroid.radius, Math.min(WIDTH - asteroid.radius, asteroid.x));
      asteroid.vx = -(asteroid.vx ?? 0);
    }
  }
  const asteroidAt = (asteroid: BomberAsteroid, time: number) => {
    const old = paths.get(asteroid.id)!;
    return { x: old.x + (asteroid.x - old.x) * time / dt,
      y: old.y + (asteroid.y - old.y) * time / dt };
  };
  const contacts: { time: number; x: number; y: number; mine: SpaceBomberMine; asteroid: BomberAsteroid }[] = [];
  for (const mine of s.mines) {
    const expiresAt = mine.expiresIn, flight = mine.flight;
    const oldX = mine.x, oldY = mine.y;
    const landsAt = flight ? flight.remaining : 0;
    const mineAt = (time: number) => {
      const progress = landsAt > 0 ? Math.min(1, time / landsAt) : 1;
      return flight ? { x: oldX + (flight.targetX - oldX) * progress,
        y: oldY + (flight.targetY - oldY) * progress } : { x: oldX, y: oldY };
    };
    const spans = flight ? [{ start: 0, end: Math.min(dt, landsAt) }, { start: landsAt, end: dt }]
      : [{ start: Math.max(0, mine.armIn), end: dt }];
    Object.assign(mine, mineAt(dt));
    if (flight) {
      flight.remaining = Math.max(0, landsAt - dt);
      mine.armIn = flight.remaining;
      if (flight.remaining <= 1e-9) { mine.x = flight.targetX; mine.y = flight.targetY; mine.armIn = 0; delete mine.flight; }
    } else mine.armIn = Math.max(0, mine.armIn - dt);
    mine.expiresIn -= dt;
    for (const asteroid of s.asteroids) for (const span of spans) {
      const start = span.start, end = Math.min(span.end, dt, expiresAt);
      if (start > end || start >= expiresAt) continue;
      const from = mineAt(start), to = mineAt(end), a = asteroidAt(asteroid, start), b = asteroidAt(asteroid, end);
      const entry = circleEntry(a.x - from.x, a.y - from.y,
        b.x - a.x + from.x - to.x, b.y - a.y + from.y - to.y, asteroid.radius + 8);
      if (entry !== null) {
        const time = start + entry * (end - start);
        if (time < expiresAt) contacts.push({ time, ...mineAt(time), mine, asteroid });
      }
    }
  }
  // Merge both swept event streams. Only equal-time contacts give mines priority;
  // a later explosion cannot undo a hull impact or score an already removed asteroid.
  type ContactEvent =
    | { kind: 'mine'; time: number; contact: typeof contacts[number] }
    | { kind: 'hull'; time: number; id: number };
  const events: ContactEvent[] = contacts.map(contact => ({ kind: 'mine', time: contact.time, contact }));
  for (const asteroid of s.asteroids) {
    const old = paths.get(asteroid.id)!;
    const entry = circleEntry(old.x - oldShipX, old.y - s.y,
      asteroid.x - old.x - (s.x - oldShipX), asteroid.y - old.y,
      asteroid.radius + BOMBER_PLAYER_RADIUS, true);
    if (entry !== null) events.push({ kind: 'hull', time: entry * dt, id: asteroid.id });
  }
  events.sort((a, b) => a.time - b.time
    || (a.kind === 'mine' ? 0 : 1) - (b.kind === 'mine' ? 0 : 1)
    || (a.kind === 'mine' ? a.contact.mine.id : a.id) - (b.kind === 'mine' ? b.contact.mine.id : b.id)
    || (a.kind === 'mine' ? a.contact.asteroid.id : a.id) - (b.kind === 'mine' ? b.contact.asteroid.id : b.id));
  const destroyed = new Set<number>(), detonated = new Set<number>(), collided = new Set<number>();
  let damageAllowedAt = oldGrace;
  for (const event of events) {
    if (event.kind === 'hull') {
      if (destroyed.has(event.id) || collided.has(event.id)) continue;
      collided.add(event.id);
      if (event.time >= damageAllowedAt) {
        s.impacts++; s.hull = Math.max(0, s.hull - 1);
        damageAllowedAt = event.time + BOMBER_COLLISION_GRACE;
        s.invulnerable = damageAllowedAt - dt; s.impactFlash = .18;
      }
      continue;
    }
    const { time, x, y, mine, asteroid } = event.contact;
    if (detonated.has(mine.id) || destroyed.has(asteroid.id) || collided.has(asteroid.id)) continue;
    detonated.add(mine.id); destroyed.add(asteroid.id);
    s.explosions.push({ x, y, radius: mine.blastRadius, remaining: .28 - (dt - time) });
    for (const candidate of s.asteroids) {
      if (collided.has(candidate.id) || destroyed.has(candidate.id)) continue;
      const position = asteroidAt(candidate, time);
      if (Math.hypot(position.x - x, position.y - y) <= mine.blastRadius + 1e-9) destroyed.add(candidate.id);
    }
  }
  s.destroyed += destroyed.size;
  s.mines = s.mines.filter(mine => mine.expiresIn > 0 && !detonated.has(mine.id));
  s.asteroids = s.asteroids.filter(asteroid => !destroyed.has(asteroid.id) && !collided.has(asteroid.id));
  // Escaping asteroids are safe misses, not ship impacts or scoring events.
  s.asteroids = s.asteroids.filter(asteroid => asteroid.y + asteroid.radius >= -10);
  s.finished = s.practice ? detonated.size > 0 : s.hull <= 0 || s.elapsed >= DURATION;
}

export function bomberScoreFor(s: BomberState): number {
  return s.destroyed * 100 + Math.round(s.elapsed * 5) + s.hull * 100;
}

export function bomberResultText(config: FlightConfig, s: BomberState): string {
  return [
    'Galaxy Grown — Asteroid Field / Bomber',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — mine blast target has half normal area' : 'No'}`,
    `Score: ${bomberScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Destroyed: ${s.destroyed} • Mines: ${s.minesPlaced}`,
    ratingReportText('asteroid-bomber', bomberScoreFor(s), s.hull <= 0),
    `Hull: ${s.hull}/3 • Asteroid impacts: ${s.impacts}`,
    s.hull > 0 ? 'Field cleared' : 'Hull depleted',
    'GM determines campaign outcome.',
  ].join('\n');
}

export type LifeSupportRoute = 'Thrusters' | 'Shields' | 'Guns';
export type LifeSupportPacketKind = 'power' | 'heart' | 'overload';
export interface LifeSupportTuning { speed: number; spawnEvery: number }

// Initial playtest values, not GM-approved balance.
export const LIFE_SUPPORT_TUNING: Record<Difficulty, LifeSupportTuning> = {
  Hard: { speed: 142, spawnEvery: 0.72 },
  Medium: { speed: 126, spawnEvery: 0.88 },
  Easy: { speed: 110, spawnEvery: 1.06 },
  'Very Easy': { speed: 96, spawnEvery: 1.28 },
};
export const LIFE_SUPPORT_ROUTES: readonly LifeSupportRoute[] = ['Thrusters', 'Shields', 'Guns'];
export const LIFE_SUPPORT_BAY = {
  centerX: { Thrusters: 92, Shields: WIDTH / 2, Guns: WIDTH - 92 },
  top: 458, width: 104, height: 82,
} as const;

export const LIFE_SUPPORT_SWITCH_Y = 405;
export const LIFE_SUPPORT_MAX_INTEGRITY = 5;
export const LIFE_SUPPORT_PACKET_CYCLE = 12;

export interface LifeSupportPacket {
  id: number;
  x: number;
  y: number;
  speed: number;
  target: LifeSupportRoute;
  kind: LifeSupportPacketKind;
}
export interface LifeSupportInput { route: LifeSupportRoute }
export interface LifeSupportRoutingFeedback {
  kind: LifeSupportPacketKind;
  expectedRoute: LifeSupportRoute;
  selectedRoute: LifeSupportRoute;
  correct: boolean;
  integrityDelta: number;
}
export interface LifeSupportState {
  elapsed: number;
  integrity: number;
  routed: number;
  mistakes: number;
  heartsRouted: number;
  overloadsRouted: number;
  spawnIn: number;
  spawnIndex: number;
  nextId: number;
  selectedRoute: LifeSupportRoute;
  packets: LifeSupportPacket[];
  finished: boolean;
  lastResult: 'correct' | 'incorrect' | null;
  routingFeedback: LifeSupportRoutingFeedback | null;
  feedbackTime: number;
}

/**
 * Every complete 12-packet cycle has an exact, deterministic special-packet mix.
 * Standard: two hearts and one overload. Natural 1: one heart and two overloads.
 */
export function lifeSupportPacketKind(spawnIndex: number, naturalOne: boolean): LifeSupportPacketKind {
  const slot = ((spawnIndex % LIFE_SUPPORT_PACKET_CYCLE) + LIFE_SUPPORT_PACKET_CYCLE) % LIFE_SUPPORT_PACKET_CYCLE + 1;
  if (naturalOne) {
    if (slot === 11) return 'heart';
    if (slot === 4 || slot === 8) return 'overload';
  } else {
    if (slot === 5 || slot === 11) return 'heart';
    if (slot === 8) return 'overload';
  }
  return 'power';
}

export function createLifeSupport(): LifeSupportState {
  return {
    elapsed: 0, integrity: LIFE_SUPPORT_MAX_INTEGRITY, routed: 0, mistakes: 0,
    heartsRouted: 0, overloadsRouted: 0, spawnIn: 0.7, spawnIndex: 0,
    nextId: 1, selectedRoute: 'Shields', packets: [], finished: false,
    lastResult: null, feedbackTime: 0, routingFeedback: null,
  };
}

export function stepLifeSupport(
  s: LifeSupportState,
  config: FlightConfig,
  input: LifeSupportInput,
  dt: number,
  random: () => number = Math.random,
): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  const tuning = LIFE_SUPPORT_TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.feedbackTime = Math.max(0, s.feedbackTime - dt);
  s.selectedRoute = input.route;
  s.spawnIn -= dt;

  while (s.spawnIn <= 0) {
    const kind = lifeSupportPacketKind(s.spawnIndex, config.naturalOne);
    const target = kind === 'heart' ? 'Shields'
      : kind === 'overload' ? 'Guns'
        : LIFE_SUPPORT_ROUTES[Math.min(2, Math.floor(random() * LIFE_SUPPORT_ROUTES.length))];
    s.packets.push({
      id: s.nextId++, x: WIDTH / 2, y: 42, speed: tuning.speed * (0.94 + random() * 0.12),
      target, kind,
    });
    s.spawnIndex++;
    s.spawnIn += tuning.spawnEvery;
  }

  for (const packet of s.packets) packet.y += packet.speed * dt;
  const arriving = s.packets.filter(packet => packet.y >= LIFE_SUPPORT_SWITCH_Y);
  for (const packet of arriving) {
    const integrityBefore = s.integrity;
    if (packet.target === s.selectedRoute) {
      s.routed++;
      if (packet.kind === 'heart') {
        s.heartsRouted++;
        s.integrity = Math.min(LIFE_SUPPORT_MAX_INTEGRITY, s.integrity + 1);
      } else if (packet.kind === 'overload') {
        s.overloadsRouted++;
      }
      s.lastResult = 'correct';
    } else {
      s.mistakes++;
      s.integrity = Math.max(0, s.integrity - (packet.kind === 'overload' ? 2 : 1));
      s.lastResult = 'incorrect';
    }
    s.routingFeedback = { kind: packet.kind, expectedRoute: packet.target,
      selectedRoute: s.selectedRoute, correct: packet.target === s.selectedRoute,
      integrityDelta: s.integrity - integrityBefore };
    s.feedbackTime = 0.22;
  }
  if (arriving.length) {
    const ids = new Set(arriving.map(packet => packet.id));
    s.packets = s.packets.filter(packet => !ids.has(packet.id));
  }
  s.finished = s.integrity <= 0 || s.elapsed >= DURATION;
}

export function lifeSupportScoreFor(s: LifeSupportState): number {
  return s.routed * 100 + (s.heartsRouted + s.overloadsRouted) * 50 + s.integrity * 100;
}

export function lifeSupportResultText(config: FlightConfig, s: LifeSupportState): string {
  return [
    'Galaxy Grown — Asteroid Field / Life Support',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — one heart and two overloads per 12 packets' : 'No — two hearts and one overload per 12 packets'}`,
    `Score: ${lifeSupportScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Correct routes: ${s.routed} • Mistakes: ${s.mistakes}`,
    ratingReportText('asteroid-life-support', lifeSupportScoreFor(s), s.integrity <= 0),
    `Integrity: ${s.integrity}/${LIFE_SUPPORT_MAX_INTEGRITY} • Hearts: ${s.heartsRouted} • Overloads cleared: ${s.overloadsRouted}`,
    s.integrity > 0 ? 'Systems stabilized' : 'Systems failed',
    'GM determines campaign outcome.',
  ].join('\n');
}

export interface SpaceBattleTuning {
  enemySpeed: number;
  enemySpawnEvery: number;
  enemyFireEvery: number;
  shotSpeed: number;
  fuelSpawnEvery: number;
  pilotSpeed: number;
}

// Initial playtest values, not GM-approved balance.
export const SPACE_BATTLE_TUNING: Record<Difficulty, SpaceBattleTuning> = {
  Hard: { enemySpeed: 145, enemySpawnEvery: 1.15, enemyFireEvery: 1.00, shotSpeed: 230, fuelSpawnEvery: 3.8, pilotSpeed: 210 },
  Medium: { enemySpeed: 125, enemySpawnEvery: 1.45, enemyFireEvery: 1.25, shotSpeed: 205, fuelSpawnEvery: 3.4, pilotSpeed: 225 },
  Easy: { enemySpeed: 105, enemySpawnEvery: 1.80, enemyFireEvery: 1.50, shotSpeed: 180, fuelSpawnEvery: 3.0, pilotSpeed: 240 },
  'Very Easy': { enemySpeed: 85, enemySpawnEvery: 2.20, enemyFireEvery: 1.80, shotSpeed: 155, fuelSpawnEvery: 2.6, pilotSpeed: 255 },
};
export const SPACE_BATTLE_STARTING_FUEL = 18;
export const SPACE_BATTLE_MAX_FUEL = 30;
export const FUEL_PICKUP_VALUE = 8;

export interface EnemyShip {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  vx: number;
  shotIn: number;
}
export interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}
export interface FuelCell {
  id: number;
  x: number;
  y: number;
  radius: number;
  speed: number;
  value: number;
}
export type SpaceBattleEndReason = 'time' | 'hull' | 'fuel' | null;
export interface SpaceBattlePilotState {
  x: number;
  y: number;
  elapsed: number;
  hull: number;
  hits: number;
  invulnerable: number;
  fuel: number;
  fuelCollected: number;
  fuelPickupFlash: number;
  enemySpawnIn: number;
  fuelSpawnIn: number;
  enemies: EnemyShip[];
  shots: EnemyShot[];
  fuelCells: FuelCell[];
  nextId: number;
  finished: boolean;
  endReason: SpaceBattleEndReason;
  impactFlash: number;
}

export function createSpaceBattlePilot(): SpaceBattlePilotState {
  return {
    x: WIDTH / 2, y: HEIGHT - 85, elapsed: 0, hull: 3, hits: 0,
    invulnerable: 0, fuel: SPACE_BATTLE_STARTING_FUEL, fuelCollected: 0, fuelPickupFlash: 0,
    enemySpawnIn: 0.8, fuelSpawnIn: 2.2, enemies: [], shots: [], fuelCells: [],
    nextId: 1, finished: false, endReason: null, impactFlash: 0,
  };
}

export function spaceBattlePilotSpeed(config: FlightConfig): number {
  return SPACE_BATTLE_TUNING[difficultyFor(config.total)].pilotSpeed * (config.naturalOne ? ENGINE_MULTIPLIER : 1);
}

export function stepSpaceBattlePilot(
  s: SpaceBattlePilotState,
  config: FlightConfig,
  input: { x: number; y: number },
  dt: number,
  random: () => number = Math.random,
): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  const tuning = SPACE_BATTLE_TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.fuel = Math.max(0, s.fuel - dt);
  s.fuelPickupFlash = Math.max(0, s.fuelPickupFlash - dt);
  s.invulnerable = Math.max(0, s.invulnerable - dt);
  s.impactFlash = Math.max(0, s.impactFlash - dt);

  const magnitude = Math.max(1, Math.hypot(input.x, input.y));
  s.x = Math.max(18, Math.min(WIDTH - 18, s.x + input.x / magnitude * spaceBattlePilotSpeed(config) * dt));
  s.y = Math.max(22, Math.min(HEIGHT - 22, s.y + input.y / magnitude * spaceBattlePilotSpeed(config) * dt));

  s.enemySpawnIn -= dt;
  while (s.enemySpawnIn <= 0) {
    const radius = 16;
    s.enemies.push({
      id: s.nextId++, x: radius + random() * (WIDTH - radius * 2), y: -radius - 4,
      radius, speed: tuning.enemySpeed * (0.88 + random() * 0.24),
      vx: (random() - 0.5) * 42,
      shotIn: tuning.enemyFireEvery * (0.65 + random() * 0.7),
    });
    s.enemySpawnIn += tuning.enemySpawnEvery;
  }

  s.fuelSpawnIn -= dt;
  while (s.fuelSpawnIn <= 0) {
    const radius = 11;
    s.fuelCells.push({
      id: s.nextId++, x: radius + random() * (WIDTH - radius * 2), y: -radius - 4,
      radius, speed: 82 + random() * 24, value: FUEL_PICKUP_VALUE,
    });
    s.fuelSpawnIn += tuning.fuelSpawnEvery;
  }

  for (const enemy of s.enemies) {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.speed * dt;
    if (enemy.x < enemy.radius || enemy.x > WIDTH - enemy.radius) {
      enemy.x = Math.max(enemy.radius, Math.min(WIDTH - enemy.radius, enemy.x));
      enemy.vx *= -1;
    }
    enemy.shotIn -= dt;
    while (enemy.shotIn <= 0 && enemy.y < HEIGHT - 80) {
      const dx = s.x - enemy.x;
      const dy = s.y - enemy.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      s.shots.push({ x: enemy.x, y: enemy.y + enemy.radius, vx: dx / length * tuning.shotSpeed, vy: dy / length * tuning.shotSpeed, radius: 5 });
      enemy.shotIn += tuning.enemyFireEvery;
    }
  }
  for (const shot of s.shots) { shot.x += shot.vx * dt; shot.y += shot.vy * dt; }
  for (const cell of s.fuelCells) cell.y += cell.speed * dt;

  const collected = s.fuelCells.filter(cell => Math.hypot(cell.x - s.x, cell.y - s.y) < cell.radius + PILOT_RADIUS);
  if (collected.length) {
    s.fuelCollected += collected.length;
    s.fuelPickupFlash = .6;
    s.fuel = Math.min(SPACE_BATTLE_MAX_FUEL, s.fuel + collected.reduce((sum, cell) => sum + cell.value, 0));
    const ids = new Set(collected.map(cell => cell.id));
    s.fuelCells = s.fuelCells.filter(cell => !ids.has(cell.id));
  }

  const collidingEnemies = s.enemies.filter(enemy => Math.hypot(enemy.x - s.x, enemy.y - s.y) < enemy.radius + PILOT_RADIUS);
  const collidingShots = s.shots.filter(shot => Math.hypot(shot.x - s.x, shot.y - s.y) < shot.radius + PILOT_RADIUS);
  if ((collidingEnemies.length || collidingShots.length) && !s.invulnerable) {
    s.hits++;
    s.hull--;
    s.invulnerable = 1.25;
    s.impactFlash = 0.18;
  }
  if (collidingEnemies.length) {
    const ids = new Set(collidingEnemies.map(enemy => enemy.id));
    s.enemies = s.enemies.filter(enemy => !ids.has(enemy.id));
  }
  if (collidingShots.length) {
    const collided = new Set(collidingShots);
    s.shots = s.shots.filter(shot => !collided.has(shot));
  }

  s.enemies = s.enemies.filter(enemy => enemy.y - enemy.radius < HEIGHT + 20);
  s.shots = s.shots.filter(shot => shot.y < HEIGHT + 20 && shot.y > -20 && shot.x > -20 && shot.x < WIDTH + 20);
  s.fuelCells = s.fuelCells.filter(cell => cell.y - cell.radius < HEIGHT + 20);

  if (s.hull <= 0) { s.finished = true; s.endReason = 'hull'; }
  else if (s.fuel <= 0) { s.finished = true; s.endReason = 'fuel'; }
  else if (s.elapsed >= DURATION) { s.finished = true; s.endReason = 'time'; }
}

export function advanceSpaceBattlePilotFrame(state: SpaceBattlePilotState, config: FlightConfig,
  readInput: (x: number, y: number) => { x: number; y: number }, milliseconds: number,
  random: () => number = Math.random) {
  for (let offset = 0; offset < milliseconds && !state.finished; offset += 50) {
    stepSpaceBattlePilot(state, config, readInput(state.x, state.y), Math.min(50, milliseconds - offset) / 1000, random);
  }
}

export function spaceBattlePilotScoreFor(s: SpaceBattlePilotState): number {
  return Math.round(s.elapsed * 10) + s.hull * 100 + s.fuelCollected * 50;
}

export function spaceBattlePilotResultText(config: FlightConfig, s: SpaceBattlePilotState): string {
  const outcome = s.endReason === 'time' ? 'Battle run complete' : s.endReason === 'fuel' ? 'Fuel depleted' : 'Hull depleted';
  return [
    'Galaxy Grown — Space Battle / Pilot',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — overloaded engine (60% movement speed)' : 'No'}`,
    `Score: ${spaceBattlePilotScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Fuel collected: ${s.fuelCollected}`,
    ratingReportText('space-pilot', spaceBattlePilotScoreFor(s), s.endReason === 'hull' || s.endReason === 'fuel' || s.hull <= 0 || s.fuel <= 0),
    `Fuel: ${s.fuel.toFixed(1)}s • Hits: ${s.hits} • Hull: ${s.hull}/3`,
    outcome,
    'GM determines campaign outcome.',
  ].join('\n');
}

export interface SpaceBattleBomberTuning {
  enemySpeed: number;
  pursuerSpawnEvery: number;
}

// Initial playtest values, not GM-approved balance.
export const SPACE_BATTLE_BOMBER_TUNING: Record<Difficulty, SpaceBattleBomberTuning> = {
  Hard: { enemySpeed: 180, pursuerSpawnEvery: 1.05 },
  Medium: { enemySpeed: 155, pursuerSpawnEvery: 1.28 },
  Easy: { enemySpeed: 130, pursuerSpawnEvery: 1.55 },
  'Very Easy': { enemySpeed: 105, pursuerSpawnEvery: 1.90 },
};
export const SPACE_BOMBER_MINE_COOLDOWN = 0.85;
export const SPACE_BOMBER_LAUNCH_DISTANCE = 100;
export const SPACE_BOMBER_LAUNCH_SPEED = 500;
export const SPACE_BOMBER_AIM_SPEED = 120 * Math.PI / 180;
export const SPACE_BOMBER_PASS_TIME = 0.3;
export const SPACE_BOMBER_MINE_LIFETIME = 4.5;
export const SPACE_BOMBER_BLAST_RADIUS = 58;
export const SPACE_BOMBER_PLAYER_RADIUS = 13;
export const SPACE_BOMBER_COLLISION_GRACE = 1.25;

export interface SpaceBomberEnemy {
  id: number; x: number; y: number; radius: number; speed: number;
  warningRemaining: number;
}
/** One frame's mine press, consumed even if the weapon is cooling down. */
export interface SpaceBattleBomberInput {
  placing: boolean;
  aim?: { x: number; y: number };
  launch?: { x: number; y: number };
  turn?: number;
  straight?: boolean;
}
export interface SpaceBomberMine extends Mine {
  flight?: { x: number; y: number; targetX: number; targetY: number; duration: number; remaining: number };
}
export interface SpaceBomberPass extends SpaceBomberEnemy { remaining: number; side: -1 | 1 }
export function spaceBomberLanding(ship: { x: number; y: number; aimAngle: number; aimDistance: number }) {
  const rack = mineDropPosition(ship);
  const angle = Math.max(0, Math.min(Math.PI, ship.aimAngle));
  const distance = Math.max(0, Math.min(SPACE_BOMBER_LAUNCH_DISTANCE, ship.aimDistance));
  return { x: rack.x + Math.cos(angle) * distance, y: rack.y + Math.sin(angle) * distance };
}
function aftTarget(point: { x: number; y: number }, ship: { x: number; y: number }) {
  const rack = mineDropPosition(ship), dx = point.x - rack.x, dy = point.y - rack.y;
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || dy < 0) return null;
  return { aimAngle: dx === 0 && dy === 0 ? Math.PI / 2 : Math.atan2(dy, dx),
    aimDistance: Math.min(SPACE_BOMBER_LAUNCH_DISTANCE, Math.hypot(dx, dy)) };
}
/** Shared launcher: pointer coordinates use the rack displayed before automatic flight advances. */
function prepareAftMine(
  s: Pick<SpaceBattleBomberState, 'x' | 'y' | 'aimAngle' | 'aimDistance' | 'nextId'>,
  input: SpaceBattleBomberInput, dt: number, ready: boolean, blastRadius: number, lifetime: number,
): SpaceBomberMine | null {
  if (input.aim) {
    const target = aftTarget(input.aim, s);
    if (target) Object.assign(s, target);
  }
  if (input.straight) s.aimAngle = Math.PI / 2;
  else if (input.turn) s.aimAngle = Math.max(0, Math.min(Math.PI,
    s.aimAngle + Math.max(-1, Math.min(1, input.turn)) * SPACE_BOMBER_AIM_SPEED * dt));
  const release = input.launch ? aftTarget(input.launch, s) : { aimAngle: s.aimAngle, aimDistance: s.aimDistance };
  // Forward releases and attempts during cooldown are discarded, never redirected or banked.
  if (!input.placing || release === null || !ready) return null;
  Object.assign(s, release);
  const rack = mineDropPosition(s), target = spaceBomberLanding(s);
  const duration = s.aimDistance / SPACE_BOMBER_LAUNCH_SPEED;
  return { id: s.nextId++, ...rack, blastRadius, armIn: duration, expiresIn: lifetime,
    ...(duration > 0 ? { flight: { ...rack, targetX: target.x, targetY: target.y, duration, remaining: duration } } : {}) };
}
/** First entry of a relative segment into a collision circle, including its start. */
function circleEntry(x: number, y: number, dx: number, dy: number, radius: number, strict = false): number | null {
  return sphereEntry(x, y, 0, dx, dy, 0, radius, strict);
}

function sphereEntry(x: number, y: number, z: number, dx: number, dy: number, dz: number, radius: number, strict = false): number | null {
  const c = x * x + y * y + z * z - radius * radius;
  if (strict ? c < 0 : c <= 0) return 0;
  const a = dx * dx + dy * dy + dz * dz;
  if (a === 0) return null;
  const b = 2 * (x * dx + y * dy + z * dz), discriminant = b * b - 4 * a * c;
  if (strict ? discriminant <= 0 : discriminant < 0) return null;
  const t = (-b - Math.sqrt(discriminant)) / (2 * a);
  return t >= 0 && (strict ? t < 1 : t <= 1) ? t : null;
}
export interface SpaceBattleBomberState {
  x: number;
  y: number;
  aimAngle: number;
  aimDistance: number;
  elapsed: number;
  hull: number;
  hits: number;
  destroyed: number;
  minesPlaced: number;
  mineCooldown: number;
  invulnerable: number;
  pursuerSpawnIn: number;
  enemies: SpaceBomberEnemy[];
  mines: SpaceBomberMine[];
  passes: SpaceBomberPass[];
  explosions: Explosion[];
  nextId: number;
  impactFlash: number;
  finished: boolean;
}

/** Natural 1 affects this mode's circular mine blast target, independently of difficulty. */
export function spaceBomberBlastRadius(config: FlightConfig): number {
  return SPACE_BOMBER_BLAST_RADIUS * (config.naturalOne ? BOMBER_IMPAIRMENT_SCALE : 1);
}

export function createSpaceBattleBomber(): SpaceBattleBomberState {
  return {
    // Upper-quarter station leaves room to read pursuers and lay mines. Provisional tuning.
    x: WIDTH / 2, y: HEIGHT * 0.25, aimAngle: Math.PI / 2, aimDistance: SPACE_BOMBER_LAUNCH_DISTANCE, elapsed: 0, hull: 3, hits: 0, destroyed: 0,
    minesPlaced: 0, mineCooldown: 0,
    invulnerable: 0, pursuerSpawnIn: 1.1,
    enemies: [], mines: [], passes: [], explosions: [], nextId: 1,
    impactFlash: 0, finished: false,
  };
}

export function stepSpaceBattleBomber(
  s: SpaceBattleBomberState,
  config: FlightConfig,
  input: SpaceBattleBomberInput,
  dt: number,
  random: () => number = Math.random,
): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  if (dt <= 0) return;
  const tuning = SPACE_BATTLE_BOMBER_TUNING[difficultyFor(config.total)];
  const oldShipX = s.x, oldGrace = s.invulnerable;
  s.elapsed += dt;
  s.invulnerable = Math.max(0, s.invulnerable - dt);
  s.mineCooldown = Math.max(0, s.mineCooldown - dt);
  s.impactFlash = Math.max(0, s.impactFlash - dt);
  for (const explosion of s.explosions) explosion.remaining -= dt;
  s.explosions = s.explosions.filter(explosion => explosion.remaining > 0);
  for (const pass of s.passes) {
    pass.x += pass.side * 180 * dt; pass.y -= pass.speed * dt; pass.remaining -= dt;
  }
  s.passes = s.passes.filter(pass => pass.remaining > 0);

  const launched = prepareAftMine(s, input, dt, s.mineCooldown <= 0, spaceBomberBlastRadius(config), SPACE_BOMBER_MINE_LIFETIME);
  if (launched) {
    s.mines.push(launched); s.minesPlaced++; s.mineCooldown = SPACE_BOMBER_MINE_COOLDOWN;
  }

  s.x = automaticShipX(s.elapsed);

  // Preserve each entity's exact within-step path, including a fractional spawn.
  const paths = new Map<number, { y: number; start: number; end: number }>();
  const advanceEnemy = (enemy: SpaceBomberEnemy, start: number) => {
    const y = enemy.y;
    const crossing = y < s.y ? start : enemy.speed > 0 ? start + (y - s.y) / enemy.speed : Infinity;
    paths.set(enemy.id, { y, start, end: Math.min(dt, crossing) });
    enemy.y -= enemy.speed * (dt - start);
    enemy.warningRemaining = Math.max(0, enemy.warningRemaining - (dt - start));
  };
  for (const enemy of s.enemies) advanceEnemy(enemy, 0);
  s.pursuerSpawnIn -= dt;
  while (s.pursuerSpawnIn <= 0) {
    const radius = 16, speed = tuning.enemySpeed * (0.88 + random() * 0.24);
    const age = -s.pursuerSpawnIn, spawnY = HEIGHT + radius + 4;
    const interceptTime = s.elapsed - age + (spawnY - s.y) / speed;
    const enemy = { id: s.nextId++, x: automaticShipX(interceptTime),
      y: spawnY, radius, speed, warningRemaining: 0.8 };
    s.enemies.push(enemy); advanceEnemy(enemy, dt - age);
    s.pursuerSpawnIn += tuning.pursuerSpawnEvery;
  }
  const enemyY = (enemy: SpaceBomberEnemy, time: number) => {
    const path = paths.get(enemy.id)!;
    return path.y - enemy.speed * (time - path.start);
  };
  const contacts: { time: number; x: number; y: number; mine: SpaceBomberMine; enemy: SpaceBomberEnemy }[] = [];
  for (const mine of s.mines) {
    // Releases start at time zero of this step, so movement and contact defense
    // include the release frame for travelling and stationary mines alike.
    const expiresAt = mine.expiresIn, flight = mine.flight;
    const oldX = mine.x, oldY = mine.y;
    const landsAt = flight ? (flight.remaining <= dt + 1e-9 ? Math.min(dt, Math.max(0, flight.remaining)) : flight.remaining) : 0;
    const mineAt = (time: number) => {
      if (!flight) return { x: oldX, y: oldY };
      const progress = landsAt > 0 ? Math.min(1, time / landsAt) : 1;
      return { x: oldX + (flight.targetX - oldX) * progress,
        y: oldY + (flight.targetY - oldY) * progress };
    };
    const spans = flight
      ? [{ start: 0, end: Math.min(dt, landsAt) }, { start: landsAt, end: dt }]
      : [{ start: Math.max(0, mine.armIn), end: dt }];
    const position = mineAt(dt);
    mine.x = position.x; mine.y = position.y;
    if (flight) {
      flight.remaining = Math.max(0, landsAt - dt);
      if (flight.remaining <= 1e-9) {
        mine.x = flight.targetX; mine.y = flight.targetY; delete mine.flight;
        mine.armIn = 0;
      } else mine.armIn = flight.remaining;
    } else mine.armIn = Math.max(0, mine.armIn - dt);
    mine.expiresIn -= dt;
    // Sweep relative mine/enemy motion separately before and after landing.
    for (const enemy of s.enemies) {
      const path = paths.get(enemy.id)!;
      if (path.y < s.y) continue;
      for (const span of spans) {
        const start = Math.max(span.start, path.start), end = Math.min(span.end, dt, expiresAt, path.end);
        if (start > end || start >= expiresAt) continue;
        const from = mineAt(start), to = mineAt(end);
        const y0 = enemyY(enemy, start), y1 = enemyY(enemy, end);
        const entry = circleEntry(enemy.x - from.x, y0 - from.y,
          from.x - to.x, y1 - y0 + from.y - to.y, enemy.radius + 8);
        if (entry === null) continue;
        const time = start + entry * (end - start);
        if (time < expiresAt) contacts.push({ time, ...mineAt(time), mine, enemy });
      }
    }
  }
  contacts.sort((a, b) => a.time - b.time || a.mine.id - b.mine.id || a.enemy.id - b.enemy.id);
  const destroyedIds = new Set<number>(), detonatedMines = new Set<number>();
  for (const { time, x, y, mine, enemy } of contacts) {
    if (detonatedMines.has(mine.id) || destroyedIds.has(enemy.id)) continue;
    detonatedMines.add(mine.id); destroyedIds.add(enemy.id);
    s.explosions.push({ x, y, radius: mine.blastRadius, remaining: 0.28 - (dt - time) });
    // The tiny boundary allowance handles floating-point roundoff, not gameplay tolerance.
    for (const candidate of s.enemies) {
      const path = paths.get(candidate.id)!;
      if (path.y >= s.y && time >= path.start && time <= path.end &&
        Math.hypot(candidate.x - x, enemyY(candidate, time) - y) <= mine.blastRadius + 1e-9) {
        destroyedIds.add(candidate.id);
      }
    }
  }
  s.destroyed += destroyedIds.size;
  s.mines = s.mines.filter(mine => mine.expiresIn > 0 && !detonatedMines.has(mine.id));
  // Mine defense has priority over ship damage, as in the existing Bomber rules.
  const colliding: { enemy: SpaceBomberEnemy; time: number }[] = [];
  for (const enemy of s.enemies) {
    if (destroyedIds.has(enemy.id)) continue;
    const path = paths.get(enemy.id)!;
    if (path.y < s.y || path.end < path.start) continue;
    const shipAt = (time: number) => oldShipX + (s.x - oldShipX) * time / dt;
    const y0 = enemyY(enemy, path.start), y1 = enemyY(enemy, path.end);
    const x0 = enemy.x - shipAt(path.start), x1 = enemy.x - shipAt(path.end);
    const entry = circleEntry(x0, y0 - s.y, x1 - x0, y1 - y0,
      enemy.radius + SPACE_BOMBER_PLAYER_RADIUS, true);
    if (entry !== null) colliding.push({ enemy, time: path.start + entry * (path.end - path.start) });
  }
  colliding.sort((a, b) => a.time - b.time || a.enemy.id - b.enemy.id);
  const damaging = colliding.find(contact => contact.time >= oldGrace);
  if (damaging) {
    s.hits++; s.hull = Math.max(0, s.hull - 1);
    s.invulnerable = SPACE_BOMBER_COLLISION_GRACE - (dt - damaging.time); s.impactFlash = 0.18;
  }
  const collidedIds = new Set(colliding.map(contact => contact.enemy.id));
  s.enemies = s.enemies.filter(enemy => {
    if (destroyedIds.has(enemy.id) || collidedIds.has(enemy.id)) return false;
    if (enemy.y <= s.y) {
      const path = paths.get(enemy.id)!, remainingStep = dt - path.end;
      const side = enemy.x < WIDTH / 2 ? -1 : 1;
      s.passes.push({ ...enemy, x: enemy.x + side * 180 * remainingStep,
        remaining: SPACE_BOMBER_PASS_TIME - remainingStep, side });
      return false;
    }
    return true;
  });
  s.finished = s.hull <= 0 || s.elapsed >= DURATION;
}

export function spaceBattleBomberScoreFor(s: SpaceBattleBomberState): number {
  return s.destroyed * 100 + Math.round(s.elapsed * 5) + s.hull * 100;
}

export function spaceBattleBomberResultText(config: FlightConfig, s: SpaceBattleBomberState): string {
  return [
    'Galaxy Grown — Space Battle / Bomber',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — mine blast target has half normal area' : 'No'}`,
    `Score: ${spaceBattleBomberScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Destroyed: ${s.destroyed}`,
    ratingReportText('space-bomber', spaceBattleBomberScoreFor(s), s.hull <= 0),
    `Mines: ${s.minesPlaced} • Hull: ${s.hull}/3 • Hits: ${s.hits}`,
    s.hull > 0 ? 'Bombing run complete' : 'Hull depleted',
    'GM determines campaign outcome.',
  ].join('\n');
}

// Space Battle / Life Support uses a fixed ship interior. All values are provisional playtest tuning.
export const SPACE_LIFE_PLATFORMS = [
  { x1: 0, x2: WIDTH, y: 520 },
  { x1: 38, x2: 254, y: 410 },
  { x1: 226, x2: 442, y: 300 },
  { x1: 38, x2: 254, y: 190 },
] as const;
export const SPACE_LIFE_MAX_INTEGRITY = 5;
export const SPACE_LIFE_REPAIR_SECONDS = 1.5;
export const SPACE_LIFE_TUNING: Record<Difficulty, { spawnEvery: number; fireLifetime: number; sparkEvery: number; sparkSpeed: number }> = {
  'Very Easy': { spawnEvery: 5.2, fireLifetime: 11, sparkEvery: 3.2, sparkSpeed: 105 },
  Easy: { spawnEvery: 4.5, fireLifetime: 10, sparkEvery: 2.8, sparkSpeed: 125 },
  Medium: { spawnEvery: 3.8, fireLifetime: 9, sparkEvery: 2.4, sparkSpeed: 145 },
  Hard: { spawnEvery: 3.2, fireLifetime: 8, sparkEvery: 2, sparkSpeed: 165 },
};
export type SpaceLifeInput = { x: number; jump: boolean };
export type SpaceLifeFire = { id: number; x: number; y: number; kind: 'ordinary' | 'electrical'; remaining: number; arming?: number; sparkIn?: number; repairProgress?: number };
export type SpaceLifeIcon = { id: number; x: number; y: number; kind: 'heart' | 'overload'; remaining: number };
export type SpaceLifeSpark = { id: number; x: number; y: number; vx: number; remaining: number };
export const SPACE_LIFE_SPARK_RADIUS = 4;
export const SPACE_LIFE_SPARK_WARNING = 0.8;
export const SPACE_LIFE_FIRE_WARNING = 0.6;
export interface SpaceLifeState {
  x: number; y: number; vy: number; grounded: boolean; elapsed: number; integrity: number;
  ordinaryCleared: number; electricalRepaired: number; overloadHits: number; heartsCollected: number;
  firesExpired: number; fireIn: number; iconIn: number; iconIndex: number; nextId: number;
  repairFlashes: { x: number; y: number; remaining: number }[];
  fires: SpaceLifeFire[]; icons: SpaceLifeIcon[]; sparks: SpaceLifeSpark[];
  sparkHits: number; fireContactHits: number; invulnerable: number; finished: boolean;
}
const SPACE_LIFE_FIRE_SITES = [
  { x: 85, y: 520 }, { x: 395, y: 520 },
  { x: 95, y: 410 }, { x: 205, y: 410 },
  { x: 275, y: 300 }, { x: 385, y: 300 },
  { x: 95, y: 190 }, { x: 205, y: 190 },
];
export function createSpaceLifeSupport(): SpaceLifeState {
  return { x: 150, y: 520, vy: 0, grounded: true, elapsed: 0, integrity: SPACE_LIFE_MAX_INTEGRITY,
    ordinaryCleared: 0, electricalRepaired: 0, overloadHits: 0, heartsCollected: 0,
    firesExpired: 0, fireIn: 1.5, iconIn: 0.8, iconIndex: 0, nextId: 1,
    repairFlashes: [], fires: [], icons: [], sparks: [], sparkHits: 0, fireContactHits: 0, invulnerable: 0, finished: false };
}
function spaceLifeSparkContact(x0: number, y0: number, x1: number, y1: number): boolean {
  const r = SPACE_LIFE_SPARK_RADIUS;
  const rectangle = (left: number, top: number, right: number, bottom: number) => {
    let enter = 0, leave = 1;
    for (const [origin, delta, low, high] of [[x0, x1 - x0, left, right], [y0, y1 - y0, top, bottom]]) {
      if (delta === 0) { if (origin < low || origin > high) return false; }
      else {
        const a = (low - origin) / delta, b = (high - origin) / delta;
        enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
        if (enter > leave) return false;
      }
    }
    return true;
  };
  if (rectangle(-10 - r, -27, 10 + r, 0) || rectangle(-10, -27 - r, 10, r)) return true;
  const dx = x1 - x0, dy = y1 - y0, length2 = dx * dx + dy * dy;
  for (const x of [-10, 10]) for (const y of [-27, 0]) {
    const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / length2));
    if ((x0 + t * dx - x) ** 2 + (y0 + t * dy - y) ** 2 <= r * r) return true;
  }
  return false;
}

export const SPACE_LIFE_REPAIR_RANGE = 35;

export function spaceLifeRepairTarget(s: SpaceLifeState): SpaceLifeFire | undefined {
  if (!s.grounded) return;
  return s.fires.filter(fire => fire.kind === 'electrical' && fire.remaining > 0 &&
    fire.y === s.y && Math.abs(fire.x - s.x) <= SPACE_LIFE_REPAIR_RANGE)
    .sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x) || a.id - b.id)[0];
}

export function stepSpaceLifeSupport(
  s: SpaceLifeState, config: FlightConfig, input: SpaceLifeInput, dt: number,
  random: () => number = Math.random,
): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  if (dt <= 0) return;
  for (const flash of s.repairFlashes) flash.remaining -= dt;
  s.repairFlashes = s.repairFlashes.filter(flash => flash.remaining > 0);
  const previousX = s.x, previousFeet = s.y;
  const existingSparks = new Set(s.sparks.map(spark => spark.id));
  const tuning = SPACE_LIFE_TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.invulnerable = Math.max(0, s.invulnerable - dt);
  s.x = Math.max(16, Math.min(WIDTH - 16, s.x + Math.max(-1, Math.min(1, input.x)) * 220 * dt));
  if (input.jump && s.grounded) { s.vy = -540; s.grounded = false; }
  const previousY = s.y;
  s.vy += 1080 * dt;
  const nextY = s.y + s.vy * dt;
  s.grounded = false;
  s.y = nextY;
  if (s.vy >= 0) {
    for (const platform of SPACE_LIFE_PLATFORMS) {
      if (previousY <= platform.y && nextY >= platform.y && s.x >= platform.x1 + 10 && s.x <= platform.x2 - 10) {
        if (!s.grounded || platform.y < s.y) { s.y = platform.y; s.vy = 0; s.grounded = true; }
      }
    }
  }

  // A stomp must descend onto an ordinary flame; touching its side cannot clear it.
  for (const fire of s.fires) {
    if (fire.kind === 'ordinary' && previousY <= fire.y - 8 && nextY >= fire.y - 8 &&
      nextY > previousY && Math.abs(s.x - fire.x) <= 19) {
      fire.remaining = 0; s.ordinaryCleared++;
    }
  }
  const panel = spaceLifeRepairTarget(s);
  if (panel) {
    // Expiry keeps running; a repair must finish before (or exactly at) its deadline.
    const progress = panel.repairProgress ?? 0;
    const needed = SPACE_LIFE_REPAIR_SECONDS - progress;
    panel.repairProgress = Math.min(SPACE_LIFE_REPAIR_SECONDS, progress + Math.min(dt, panel.remaining));
    if (needed <= Math.min(dt, panel.remaining) + 1e-9) {
      panel.remaining = 0; s.electricalRepaired++;
      s.repairFlashes.push({ x: panel.x, y: panel.y, remaining: 0.4 });
    }
  }
  s.fires = s.fires.filter(fire => fire.remaining > 0);

  s.fireIn -= dt;
  while (s.fireIn <= 0) {
    const first = Math.floor(random() * SPACE_LIFE_FIRE_SITES.length);
    const site = Array.from({ length: SPACE_LIFE_FIRE_SITES.length }, (_, i) => SPACE_LIFE_FIRE_SITES[(first + i) % SPACE_LIFE_FIRE_SITES.length])
      .find(candidate => !s.fires.some(fire => fire.x === candidate.x && fire.y === candidate.y));
    if (site) s.fires.push({ id: s.nextId++, ...site,
      kind: random() < 0.4 ? 'electrical' : 'ordinary', remaining: tuning.fireLifetime,
      arming: SPACE_LIFE_FIRE_WARNING + dt, sparkIn: 1 + dt, repairProgress: 0 });
    s.fireIn += tuning.spawnEvery;
  }
  for (const fire of s.fires) {
    fire.remaining -= dt;
    fire.arming = Math.max(0, (fire.arming ?? 0) - dt);
    if (fire.arming < 1e-9) fire.arming = 0;
    if (fire.remaining <= 0) { s.firesExpired++; s.integrity = Math.max(0, s.integrity - 1); }
  }
  s.fires = s.fires.filter(fire => fire.remaining > 0);
  if (s.integrity <= 0) { s.finished = true; return; }

  // Containment/repair and expiry resolve before contact hazards. Repair cancels a due burst.
  for (const fire of s.fires) {
    if (fire.kind === 'electrical') {
      fire.sparkIn = (fire.sparkIn ?? 1) - dt;
      while (fire.sparkIn <= 1e-9) {
        for (const direction of [-1, 1]) s.sparks.push({ id: s.nextId++,
          x: fire.x + direction * 18, y: fire.y - 14,
          vx: direction * tuning.sparkSpeed, remaining: 4 });
        fire.sparkIn += tuning.sparkEvery;
      }
    }
  }
  const contactDamage = (kind: 'fire' | 'spark' | 'overload') => {
    if (s.invulnerable > 0) return;
    s.integrity = Math.max(0, s.integrity - 1); s.invulnerable = 1.25;
    if (kind === 'fire') s.fireContactHits++;
    else if (kind === 'spark') s.sparkHits++;
    else s.overloadHits++;
    if (s.integrity <= 0) s.finished = true;
  };
  for (const fire of s.fires) {
    if (fire.kind === 'ordinary' && (fire.arming ?? 0) <= 0 &&
      // A descending approach is safe until it reaches the existing stomp plane.
      !(nextY > previousY && previousY <= fire.y - 8 && Math.abs(s.x - fire.x) <= 19) &&
      Math.abs(s.x - fire.x) <= 22 && s.y >= fire.y - 22 && s.y - 27 <= fire.y) {
      contactDamage('fire');
      if (s.finished) return;
    }
  }
  // Relative motion sweeps a circular spark against the crew body, including moving crew.
  for (const spark of s.sparks) {
    const oldX = spark.x;
    const wasPresent = existingSparks.has(spark.id);
    const travelDt = wasPresent ? Math.min(dt, spark.remaining) : 0;
    spark.x += spark.vx * travelDt;
    spark.remaining -= travelDt;
    const crewX = wasPresent ? previousX + (s.x - previousX) * travelDt / dt : s.x;
    const crewFeet = wasPresent ? previousFeet + (s.y - previousFeet) * travelDt / dt : s.y;
    if (spaceLifeSparkContact(oldX - (wasPresent ? previousX : s.x),
      spark.y - (wasPresent ? previousFeet : s.y), spark.x - crewX, spark.y - crewFeet)) {
      spark.remaining = 0; contactDamage('spark');
      if (s.finished) return;
    }
  }
  s.sparks = s.sparks.filter(spark => spark.remaining > 0 &&
    spark.x >= -SPACE_LIFE_SPARK_RADIUS && spark.x <= WIDTH + SPACE_LIFE_SPARK_RADIUS);

  s.iconIn -= dt;
  while (s.iconIn <= 0) {
    const kind = lifeSupportPacketKind(s.iconIndex++, config.naturalOne);
    if (kind !== 'power') {
      const site = SPACE_LIFE_FIRE_SITES[Math.floor(random() * SPACE_LIFE_FIRE_SITES.length)];
      s.icons.push({ id: s.nextId++, x: site.x, y: site.y - 19, kind, remaining: 8 });
    }
    s.iconIn += 5;
  }
  for (const icon of s.icons) {
    icon.remaining -= dt;
    if (Math.abs(s.x - icon.x) <= 19 && Math.abs(s.y - icon.y) <= 28) {
      if (icon.kind === 'heart') {
        s.heartsCollected++; s.integrity = Math.min(SPACE_LIFE_MAX_INTEGRITY, s.integrity + 1);
      } else if (s.invulnerable <= 0) {
        contactDamage('overload');
        if (s.finished) return;
      }
      icon.remaining = 0;
    }
  }
  s.icons = s.icons.filter(icon => icon.remaining > 0);
  s.finished = s.integrity <= 0 || s.elapsed >= DURATION;
}
export function spaceLifeScoreFor(s: SpaceLifeState): number {
  return s.ordinaryCleared * 100 + s.electricalRepaired * 150 + Math.round(s.elapsed * 5) + s.integrity * 100;
}
export function spaceLifeResultText(config: FlightConfig, s: SpaceLifeState): string {
  const points = spaceLifeScoreFor(s);
  return [
    'Galaxy Grown — Space Battle / Life Support',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — one heart and two overload icons per 12 opportunities' : 'No — two hearts and one overload icon per 12 opportunities'}`,
    `Score: ${points} • Time: ${s.elapsed.toFixed(1)}s • Fires stomped: ${s.ordinaryCleared} • Electrical repairs: ${s.electricalRepaired}`,
    ratingReportText('space-life-support', points, s.integrity <= 0),
    `Integrity: ${s.integrity}/${SPACE_LIFE_MAX_INTEGRITY} • Uncontained fires: ${s.firesExpired} • Hearts: ${s.heartsCollected} • Overload hits: ${s.overloadHits} • Spark hits: ${s.sparkHits} • Fire contact hits: ${s.fireContactHits}`,
    s.integrity > 0 ? 'Systems stabilized' : 'Systems failed',
    'GM determines campaign outcome.',
  ].join('\n');
}

// Space Battle Gunner values are provisional; Asteroid Gunner has separate tuning.
export const SPACE_GUNNER_DEFENSE_LINE = 492;
export const SPACE_GUNNER_AIM_SPEED = 225;
export const SPACE_GUNNER_TUNING: Record<Difficulty, {
  speed: number; spawnEvery: number; projectileSpeed: number; armoredChance: number; fireEvery: number;
}> = {
  Hard: { speed: 100, spawnEvery: 1.10, projectileSpeed: 210, armoredChance: 0.25, fireEvery: 0.42 },
  Medium: { speed: 85, spawnEvery: 1.35, projectileSpeed: 180, armoredChance: 0.15, fireEvery: 0.36 },
  Easy: { speed: 70, spawnEvery: 1.65, projectileSpeed: 150, armoredChance: 0.10, fireEvery: 0.32 },
  'Very Easy': { speed: 55, spawnEvery: 2, projectileSpeed: 120, armoredChance: 0, fireEvery: 0.28 },
};
export interface SpaceGunnerInput extends GunnerInput { x: number; y: number }
export interface SpaceGunnerAttacker {
  id: number; x: number; y: number; radius: number; speed: number;
  hp: number; maxHp: number; fired: boolean;
}
export interface SpaceGunnerProjectile {
  id: number; x: number; y: number; radius: number; speed: number;
}
export interface SpaceGunnerState {
  crosshairX: number; crosshairY: number; elapsed: number; hull: number;
  destroyed: number; intercepted: number; shots: number; impacts: number; breached: number;
  cooldown: number; spawnIn: number; grace: number; nextId: number;
  attackers: SpaceGunnerAttacker[]; projectiles: SpaceGunnerProjectile[];
  beamTime: number; beamX: number; beamY: number; impactFlash: number;
  shotFeedback: GunnerShotFeedback | null;
  finished: boolean; endReason: 'time' | 'hull' | null;
}
export function createSpaceGunner(): SpaceGunnerState {
  return { crosshairX: 240, crosshairY: 280, elapsed: 0, hull: 3,
    destroyed: 0, intercepted: 0, shots: 0, impacts: 0, breached: 0,
    cooldown: 0, spawnIn: 0.7, grace: 0, nextId: 1, attackers: [], projectiles: [],
    beamTime: 0, beamX: 240, beamY: 280, impactFlash: 0, shotFeedback: null, finished: false, endReason: null };
}
export function spaceGunnerFireEvery(config: FlightConfig): number {
  return SPACE_GUNNER_TUNING[difficultyFor(config.total)].fireEvery * (config.naturalOne ? OVERHEAT_MULTIPLIER : 1);
}
export function stepSpaceGunner(s: SpaceGunnerState, config: FlightConfig,
  input: SpaceGunnerInput, dt: number, random: () => number = Math.random): void {
  if (s.finished) return;
  dt = Math.min(Math.max(dt, 0), 0.05, DURATION - s.elapsed);
  const tuning = SPACE_GUNNER_TUNING[difficultyFor(config.total)];
  s.elapsed += dt;
  s.cooldown = s.cooldown > 0 ? s.cooldown - dt : 0;
  s.grace = Math.max(0, s.grace - dt);
  s.beamTime = Math.max(0, s.beamTime - dt);
  if (s.shotFeedback) {
    s.shotFeedback.remaining -= dt;
    if (s.shotFeedback.remaining <= 0) s.shotFeedback = null;
  }
  s.impactFlash = Math.max(0, s.impactFlash - dt);
  if (input.aimX !== undefined && input.aimY !== undefined) {
    s.crosshairX = input.aimX; s.crosshairY = input.aimY;
  } else {
    const length = Math.max(1, Math.hypot(input.x, input.y));
    s.crosshairX += input.x / length * SPACE_GUNNER_AIM_SPEED * dt;
    s.crosshairY += input.y / length * SPACE_GUNNER_AIM_SPEED * dt;
  }
  s.crosshairX = Math.max(12, Math.min(468, s.crosshairX));
  s.crosshairY = Math.max(18, Math.min(484, s.crosshairY));
  if (input.firing && s.cooldown <= 0) {
    s.shots++; s.cooldown += spaceGunnerFireEvery(config);
    s.beamTime = 0.09; s.beamX = s.crosshairX; s.beamY = s.crosshairY;
    const candidates = [
      ...s.projectiles.map(entity => ({ entity, projectile: true })),
      ...s.attackers.map(entity => ({ entity, projectile: false })),
    ].map(candidate => ({ ...candidate,
      distance: Math.hypot(candidate.entity.x - s.crosshairX, candidate.entity.y - s.crosshairY),
    })).filter(candidate => candidate.distance <= candidate.entity.radius + 7)
      .sort((a, b) => a.distance - b.distance || Number(b.projectile) - Number(a.projectile) || a.entity.id - b.entity.id);
    const target = candidates[0];
    if (target) {
      const { x, y, radius } = target.entity;
      const outcome = target.projectile ? 'intercepted'
        : (target.entity as SpaceGunnerAttacker).hp > 1 ? 'armor-hit' : 'destroyed';
      s.shotFeedback = { x, y, radius, outcome, remaining: GUNNER_SHOT_FEEDBACK_SECONDS };
    }
    if (target?.projectile) {
      s.projectiles = s.projectiles.filter(p => p.id !== target.entity.id); s.intercepted++;
    } else if (target) {
      const attacker = target.entity as SpaceGunnerAttacker;
      if (--attacker.hp <= 0) { s.attackers = s.attackers.filter(a => a.id !== attacker.id); s.destroyed++; }
    }
  }
  s.cooldown = Math.max(0, s.cooldown);
  // Existing projectiles move this step; freshly emitted projectiles move next step.
  const existingProjectiles = [...s.projectiles];
  s.spawnIn -= dt;
  while (s.spawnIn <= 0) {
    const x = 20 + random() * 440;
    const hp = random() < tuning.armoredChance ? 2 : 1;
    s.attackers.push({ id: s.nextId++, x, y: -24, radius: 20, speed: tuning.speed, hp, maxHp: hp, fired: false });
    s.spawnIn += tuning.spawnEvery;
  }
  for (const a of s.attackers) {
    a.y += a.speed * dt;
    if (!a.fired && a.y >= 180) {
      a.fired = true;
      s.projectiles.push({ id: s.nextId++, x: a.x, y: a.y + 26, radius: 10, speed: tuning.projectileSpeed });
    }
  }
  for (const p of existingProjectiles) p.y += p.speed * dt;
  const crossing = (e: { y: number; radius: number }) => e.y + e.radius >= SPACE_GUNNER_DEFENSE_LINE;
  const breaches = s.attackers.filter(crossing).length + s.projectiles.filter(crossing).length;
  s.attackers = s.attackers.filter(a => !crossing(a));
  s.projectiles = s.projectiles.filter(p => !crossing(p));
  s.breached += breaches;
  if (breaches && s.grace <= 0) {
    s.hull = Math.max(0, s.hull - 1); s.impacts++; s.grace = 1.25; s.impactFlash = 0.18;
  }
  s.finished = s.hull <= 0 || s.elapsed >= DURATION;
  if (s.finished) s.endReason = s.hull <= 0 ? 'hull' : 'time';
}
export function spaceGunnerScoreFor(s: SpaceGunnerState): number {
  return s.destroyed * 100 + s.intercepted * 25 + Math.round(s.elapsed * 5) + s.hull * 100;
}
export function spaceGunnerResultText(config: FlightConfig, s: SpaceGunnerState): string {
  return [ 'Galaxy Grown — Space Battle / Gunner',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — overheated gun (half normal fire rate)' : 'No'}`,
    `Score: ${spaceGunnerScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • Attackers destroyed: ${s.destroyed}`,
    `Projectiles intercepted: ${s.intercepted} • Shots fired: ${s.shots}`,
    ratingReportText('space-gunner', spaceGunnerScoreFor(s), s.hull <= 0),
    `Hull: ${s.hull}/3 • Damaging hits: ${s.impacts} • Breached threats: ${s.breached}`,
    s.endReason === 'hull' ? 'Hull depleted' : 'Defense complete',
    'GM determines campaign outcome.',
  ].join('\n');
}

// Boarding Party — independent repel-boarders prototypes. All tuning is provisional.
export const BOARDING_TUNING: Record<Difficulty, {
  moveSpeed: number;
  fireEvery: number;
  boarderEvery: number;
  attackTime: number;
}> = {
  Hard: { moveSpeed: 220, fireEvery: .42, boarderEvery: 1.4, attackTime: 1.2 },
  Medium: { moveSpeed: 235, fireEvery: .36, boarderEvery: 1.8, attackTime: 1.5 },
  Easy: { moveSpeed: 250, fireEvery: .32, boarderEvery: 2.2, attackTime: 1.8 },
  'Very Easy': { moveSpeed: 260, fireEvery: .28, boarderEvery: 2.6, attackTime: 2.1 },
};
// Launch tuning shared by the exterior weapon stations.
export const BOARDING_DEFENSE_TUNING: Record<Difficulty, {
  podSpeed: number;
  launchEvery: number;
}> = {
  Hard: { podSpeed: 155, launchEvery: 1.35 },
  Medium: { podSpeed: 125, launchEvery: 1.8 },
  Easy: { podSpeed: 105, launchEvery: 2.1 },
  'Very Easy': { podSpeed: 90, launchEvery: 2.5 },
};
export const BOARDING_LAUNCH_WARNING = .6;
export const BOARDING_MIN_FLIGHT = .8;
export const BOARDING_CYCLE = 12;
export const BOARDING_WARNING = 1.2;
export const BOARDING_LINE = 160;
export const BOARDING_CARRIER_RADIUS = 36;
export const BOARDING_AIM_SPEED = 225;
const BOARDING_GUNNER_AIM_PADDING = 7;
const BOARDING_GUNNER_IMPACT_FLASH = .25;

/** Fixed turret camera. Shared by aim, feedback, art and calibration. */
export function boardingTurretPose(target: { x: number; y: number }, radius = 0) {
  const scale = 220 / (Math.max(BOARDING_LINE, target.y) + 20);
  return { x: WIDTH / 2 + (target.x - WIDTH / 2) * scale,
    y: 114 + (500 - target.y) * .72 * scale, scale,
    aimRadius: radius * scale + BOARDING_GUNNER_AIM_PADDING };
}

export function boardingTurretBreachSoon(pod: Pick<BoardingPod, 'y' | 'radius' | 'vy' | 'warningRemaining'>) {
  return pod.warningRemaining <= 0 && pod.vy < 0 &&
    pod.y - pod.radius - BOARDING_LINE <= -pod.vy * .5 + 1e-9;
}
export const BOARDING_MINE_COOLDOWN = .85;
export const BOARDING_MINE_LIFETIME = 4.5;
// Provisional playtest values. Greater world y projects farther up the aft window.
const BOARDING_MINE_DRIFT_SPEED = 70;
const BOARDING_MINE_SWAY = 12;
const BOARDING_MINE_SWAY_RATE = 2 * Math.PI / 1.6;
export const BOARDING_BLAST_RADIUS = 58;
export function boardingBlastRadius(config: FlightConfig) {
  return BOARDING_BLAST_RADIUS * (config.naturalOne ? BOMBER_IMPAIRMENT_SCALE : 1);
}
export const BOARDING_VENT_RECHARGE = 8;
export const BOARDING_VENT_WARNING = .6;
export const BOARDING_COVER_WARNING = .65;
export const BOARDING_RELOCATION_TIME = 1.6;
export const BOARDING_DEPTHS = [
  { y: 205, spread: 55, scale: .65, radius: 18, attackScale: 1.25, laserTime: .9 },
  { y: 300, spread: 85, scale: .9, radius: 24, attackScale: 1, laserTime: .65 },
  { y: 400, spread: 100, scale: 1.15, radius: 30, attackScale: .85, laserTime: .45 },
] as const;
export function boardingCover(slot: number, depth: number) {
  const d = BOARDING_DEPTHS[depth];
  return { x: 240 + (slot % 2 ? 1 : -1) * (d.spread + (slot >= 2 ? 15 : -15)), y: d.y + (slot >= 2 ? 22 : -12) };
}
export const BOARDING_INTERIOR_SLOTS = [0, 1] as const;
export const BOARDING_COVER = BOARDING_INTERIOR_SLOTS.map(slot => boardingCover(slot, 0));
export const BOARDING_AIRLOCKS = [{ x: 20, y: 90, width: 95, height: 380 }, { x: 365, y: 90, width: 95, height: 380 }];
export interface BoardingPod {
  kind: 'probe' | 'shuttle';
  hp: number;
  maxHp: number;
  warningRemaining: number;
  hitFlash: number;
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}
export interface BoardingCarrier {
  startX: number;
  x: number;
  y: number;
  targetX: number;
  cycle: number;
  hp: number;
  maxHp: number;
}
export interface BoardingBoarder {
  depth: number;
  id: number;
  x: number;
  y: number;
  slot: number;
  phase: 'warning' | 'exposed' | 'relocating';
  remaining: number;
}
export interface BoardingLaser {
  id: number;
  x: number;
  y: number;
  side: number;
  duration: number;
  remaining: number;
}
export const BOARDING_EJECTION_TIME = .45;
// Generous touch-sized targets, separate from the enemy crossing zones.
export const BOARDING_AIRLOCK_TARGETS = [{ x: 100, y: 280, radius: 23 }, { x: 380, y: 280, radius: 23 }];
export interface BoardingEjection {
  x: number; y: number; scale: number; side: number; remaining: number;
}
export interface BoardingAirlock {
  openRemaining: number;
  cooldown: number;
  warning: number | null;
}
export interface BoardingInput extends SpaceGunnerInput, Partial<SpaceBattleBomberInput> {}
interface BoardingMine extends SpaceBomberMine {
  driftAge?: number;
}
export interface BoardingState {
  role: Exclude<Role, 'Pilot'>;
  x: number;
  y: number;
  elapsed: number;
  hull: number;
  grace: number;
  aimAngle: number;
  aimDistance: number;
  crosshairX: number;
  crosshairY: number;
  carrier: BoardingCarrier;
  pods: BoardingPod[];
  mines: BoardingMine[];
  explosions: Explosion[];
  boarders: BoardingBoarder[];
  lasers: BoardingLaser[];
  impactFlash: number;
  impactSide: number;
  hitFlash: number;
  hitX: number;
  hitY: number;
  launchedCraft: number;
  probesIntercepted: number;
  shuttlesIntercepted: number;
  airlocks: BoardingAirlock[];
  ejections: BoardingEjection[];
  spawnIn: number;
  nextId: number;
  cooldown: number;
  shots: number;
  minesPlaced: number;
  intercepted: number;
  carrierDamage: number;
  disabled: boolean;
  hits: number;
  breaches: number;
  shotBoarders: number;
  ejected: number;
  beamTime: number;
  beamX: number;
  beamY: number;
  finished: boolean;
  endReason: 'time' | 'hull' | 'victory' | null;
}
export function createBoarding(role: BoardingState['role']): BoardingState {
  const hp = role === 'Bomber' ? 5 : 36;
  return { role, x: 240, y: 140, elapsed: 0, hull: role === 'Life Support' ? 5 : 3, grace: 0,
    aimAngle: Math.PI / 2, aimDistance: 100, crosshairX: 240, crosshairY: role === 'Gunner' ? 260 : 300,
    carrier: { startX: 240, x: 240, y: 500, targetX: 240, cycle: -1, hp, maxHp: hp },
    pods: [], mines: [], explosions: [], boarders: [], lasers: [], impactFlash: 0, impactSide: 0, hitFlash: 0, hitX: 0, hitY: 0, launchedCraft: 0, probesIntercepted: 0, shuttlesIntercepted: 0, ejections: [], airlocks: [{ openRemaining: 0, cooldown: 0, warning: null }, { openRemaining: 0, cooldown: 0, warning: null }],
    spawnIn: 2, nextId: 1, cooldown: 0, shots: 0, minesPlaced: 0, intercepted: 0, carrierDamage: 0,
    disabled: false, hits: 0, breaches: 0, shotBoarders: 0, ejected: 0, beamTime: 0, beamX: 240, beamY: role === 'Gunner' ? 260 : 300,
    finished: false, endReason: null };
}
export const BOARDING_LIFE_PRACTICE_CONFIG: FlightConfig = { total: 15, naturalOne: false };
const BOARDING_LIFE_PRACTICE_DEPTH = 1;
export const BOARDING_LIFE_PRACTICE_DURATION = BOARDING_COVER_WARNING +
  BOARDING_TUNING.Easy.attackTime * BOARDING_DEPTHS[BOARDING_LIFE_PRACTICE_DEPTH].attackScale +
  BOARDING_RELOCATION_TIME + BOARDING_EJECTION_TIME + BOARDING_VENT_WARNING;

export function createBoardingLifePractice(): BoardingState {
  const state = createBoarding('Life Support');
  const slot = 0;
  state.boarders.push({
    id: state.nextId++, slot, depth: BOARDING_LIFE_PRACTICE_DEPTH,
    ...boardingCover(slot, BOARDING_LIFE_PRACTICE_DEPTH), phase: 'warning', remaining: BOARDING_COVER_WARNING,
  });
  state.spawnIn = DURATION;
  return state;
}

export function advanceBoardingLifePractice(
  state: BoardingState, frame: { first: BoardingInput; continued: BoardingInput }, milliseconds: number,
) {
  if (!Number.isFinite(milliseconds) || milliseconds <= 0 || state.finished) return;
  const time = Math.min(milliseconds, (BOARDING_LIFE_PRACTICE_DURATION - state.elapsed) * 1000);
  for (let offset = 0; offset < time && !state.finished; offset += 50) {
    stepBoarding(state, BOARDING_LIFE_PRACTICE_CONFIG, offset === 0 ? frame.first : frame.continued,
      Math.min(50, time - offset) / 1000);
  }
  if (state.elapsed >= BOARDING_LIFE_PRACTICE_DURATION - 1e-8) {
    state.elapsed = BOARDING_LIFE_PRACTICE_DURATION;
    state.finished = true;
    state.endReason = 'time';
  }
}

export function boardingScoreMode(role: BoardingState['role']): ScoreMode {
  return role === 'Life Support' ? 'boarding-life-support' : role === 'Gunner' ? 'boarding-gunner' : 'boarding-bomber';
}
const BOARDING_TIME_POINTS_PER_SECOND = 5;

function boardingTimePoints(elapsed: number): number {
  return Math.round(elapsed * BOARDING_TIME_POINTS_PER_SECOND);
}

export function boardingVictoryBonus(s: BoardingState): number {
  if (s.endReason !== 'victory')
    return 0;
  return 500 + boardingTimePoints(DURATION) - boardingTimePoints(s.elapsed);
}

export function boardingOutcome(s: BoardingState): string {
  if (s.endReason === 'victory')
    return 'Victory — carrier destroyed';
  return s.endReason === 'hull' ? 'Defense overwhelmed' : 'Defense complete';
}

export function boardingScoreFor(s: BoardingState): number {
  return boardingTimePoints(s.elapsed) + s.hull * 100 +
    s.intercepted * 100 + s.carrierDamage * (s.role === 'Bomber' ? 100 : 20) +
    boardingVictoryBonus(s) + s.shotBoarders * 100 + s.ejected * 125;
}
export function boardingResultText(config: FlightConfig, s: BoardingState): string {
  const impairment = s.role === 'Gunner' ? 'half firing rate'
    : s.role === 'Bomber' ? 'half mine blast area' : 'double airlock recharge';
  return [`Galaxy Grown — Boarding Party / ${s.role}`,
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — ' + impairment : 'No'}`,
    `Score: ${boardingScoreFor(s)} • Time: ${s.elapsed.toFixed(1)}s • ${s.role === 'Life Support' ? 'Integrity' : 'Hull'}: ${s.hull}/${s.role === 'Life Support' ? 5 : 3}`,
    s.role === 'Life Support' ? `Boarders shot: ${s.shotBoarders} • Ejected: ${s.ejected}`
      : `Craft intercepted: ${s.intercepted} (probes ${s.probesIntercepted}, shuttles ${s.shuttlesIntercepted}) • Carrier damage: ${s.carrierDamage} • Carrier disabled: ${s.disabled ? 'Yes' : 'No'}`,
    `Damaging hits: ${s.hits} • Boarding breaches: ${s.breaches} • Shots: ${s.shots} • Mines: ${s.minesPlaced}`,
    ratingReportText(boardingScoreMode(s.role), boardingScoreFor(s), s.hull <= 0),
    ...(s.endReason === 'victory' ? [`Victory bonus: +${boardingVictoryBonus(s)} points (500 for the carrier plus unused time)`] : []),
    boardingOutcome(s), 'GM determines campaign outcome.'].join('\n');
}
function boardingDamage(s: BoardingState, time: number, oldGrace: number, dt: number) {
  if (time < oldGrace || s.hull <= 0)
    return;
  s.hull--;
  s.hits++;
  s.grace = 1.25 - (dt - time);
}
function damageCarrier(s: BoardingState, hitTime: number) {
  if (s.carrier.hp <= 0)
    return;
  s.carrier.hp--;
  s.carrierDamage++;
  s.hitFlash = .15;
  const hit = s.role === 'Gunner' ? boardingTurretPose(s.carrier) : s.carrier;
  s.hitX = hit.x;
  s.hitY = hit.y;
  if (s.carrier.hp === 0) {
    s.disabled = true;
    s.elapsed = hitTime;
    s.finished = true;
    s.endReason = 'victory';
  }
}
function boardingAim(s: BoardingState, input: BoardingInput, dt: number) {
  if (input.aimX !== undefined && input.aimY !== undefined && Number.isFinite(input.aimX) && Number.isFinite(input.aimY)) {
    s.crosshairX = input.aimX;
    s.crosshairY = input.aimY;
  }
  else {
    const length = Math.max(1, Math.hypot(input.x, input.y));
    s.crosshairX += input.x / length * BOARDING_AIM_SPEED * dt;
    s.crosshairY += input.y / length * BOARDING_AIM_SPEED * dt;
  }
  s.crosshairX = Math.max(12, Math.min(468, s.crosshairX));
  s.crosshairY = Math.max(18, Math.min(542, s.crosshairY));
}
export function boardingInAirlock(b: {
  x: number;
  y: number;
}, side: number): boolean {
  const z = BOARDING_AIRLOCKS[side];
  return b.x >= z.x && b.x <= z.x + z.width && b.y >= z.y && b.y <= z.y + z.height;
}
/** Projection is shared by movement, targeting, art and cover — no art-derived hitboxes. */
export function boardingBoarderPose(b: BoardingBoarder) {
  const from = boardingCover(b.slot, b.depth), next = Math.min(2, b.depth + 1);
  if (b.phase !== 'relocating')
    return { ...from, scale: BOARDING_DEPTHS[b.depth].scale };
  const to = boardingCover(b.slot, next), progress = Math.max(0, Math.min(1, 1 - b.remaining / BOARDING_RELOCATION_TIME));
  const bay = { x: b.slot % 2 ? 415 : 65, y: (from.y + to.y) / 2 };
  const a = progress < 1 / 3 ? from : bay, z = progress > 2 / 3 ? to : bay;
  const t = progress < 1 / 3 ? progress * 3 : progress > 2 / 3 ? (progress - 2 / 3) * 3 : 0;
  return { x: a.x + (z.x - a.x) * t, y: a.y + (z.y - a.y) * t,
    scale: BOARDING_DEPTHS[b.depth].scale + (BOARDING_DEPTHS[next].scale - BOARDING_DEPTHS[b.depth].scale) * progress };
}
/** A control lights only during approach/occupancy, never during departure. */
export function boardingAirlockTargetActive(s: BoardingState, side: number): boolean {
  const lock = s.airlocks[side];
  return lock.cooldown <= 0 && lock.warning === null && s.boarders.some(b =>
    b.slot % 2 === side && b.phase === 'relocating' && b.remaining >= BOARDING_RELOCATION_TIME / 3 - 1e-9);
}
function stepBoardingInterior(s: BoardingState, config: FlightConfig, input: BoardingInput, dt: number, random: () => number, oldGrace: number) {
  const tuning = BOARDING_TUNING[difficultyFor(config.total)];
  const recharge = BOARDING_VENT_RECHARGE * (config.naturalOne ? 2 : 1);
  const ventEvents: {
    time: number;
    side: number;
  }[] = [];
  s.ejections = s.ejections.map(e => ({ ...e, remaining: e.remaining - dt })).filter(e => e.remaining > 0);
  boardingAim(s, input, dt);
  // A fired rifle round can hit exactly one lit control or one exposed boarder.
  const shot = input.firing && s.cooldown <= 0;
  const control = shot ? BOARDING_AIRLOCK_TARGETS.findIndex((target, side) => boardingAirlockTargetActive(s, side) &&
    Math.hypot(target.x - s.crosshairX, target.y - s.crosshairY) <= target.radius) : -1;
  for (const [side, lock] of s.airlocks.entries()) {
    lock.openRemaining = Math.max(0, lock.openRemaining - dt);
    lock.cooldown = Math.max(0, lock.cooldown - dt);
    if (side === control) {
      lock.warning = BOARDING_VENT_WARNING;
      lock.cooldown = recharge;
    }
    if (lock.warning !== null) {
      if (lock.warning <= dt + 1e-9) {
        ventEvents.push({ time: Math.min(dt, lock.warning), side });
        lock.warning = null;
      }
      else
        lock.warning -= dt;
    }
  }
  if (shot) {
    s.shots++;
    s.cooldown = tuning.fireEvery;
    s.beamTime = .09;
    s.beamX = s.crosshairX;
    s.beamY = s.crosshairY;
    const b = control >= 0 ? undefined : s.boarders.filter(b => b.phase === 'exposed' && Math.hypot(b.x - s.crosshairX, b.y - s.crosshairY) <= BOARDING_DEPTHS[b.depth].radius)
      .sort((a, b) => Math.hypot(a.x - s.crosshairX, a.y - s.crosshairY) - Math.hypot(b.x - s.crosshairX, b.y - s.crosshairY) || a.id - b.id)[0];
    if (b) {
      s.boarders = s.boarders.filter(x => x.id !== b.id);
      s.shotBoarders++;
      s.hitFlash = .15;
      s.hitX = b.x;
      s.hitY = b.y;
    }
  }
  // Resolve exact phase, vent and impact boundaries. Killing/ejecting the source never erases a fired bolt.
  let time = 0, grace = oldGrace;
  while (time < dt - 1e-9 && s.hull > 0) {
    const nextVent = ventEvents.filter(e => e.time >= time - 1e-9).sort((a, b) => a.time - b.time)[0];
    const span = Math.min(dt - time, ...s.boarders.map(b => Math.max(0, b.remaining)), ...s.lasers.map(l => Math.max(0, l.remaining)), nextVent ? Math.max(0, nextVent.time - time) : Infinity);
    for (const b of s.boarders) {
      b.remaining -= span;
      if (b.phase === 'relocating') {
        const pose = boardingBoarderPose(b);
        b.x = pose.x;
        b.y = pose.y;
      }
    }
    for (const laser of s.lasers)
      laser.remaining -= span;
    time += span;
    for (const e of ventEvents.filter(e => Math.abs(e.time - time) < 1e-8)) {
      const ids = new Set(s.boarders.filter(b => boardingInAirlock(b, e.side)).map(b => b.id));
      s.airlocks[e.side].openRemaining = Math.max(0, BOARDING_EJECTION_TIME - (dt - time));
      for (const b of s.boarders.filter(b => ids.has(b.id))) {
        const remaining = BOARDING_EJECTION_TIME - (dt - time);
        if (remaining > 0) s.ejections.push({ x: b.x, y: b.y, scale: boardingBoarderPose(b).scale, side: e.side, remaining });
      }
      s.ejected += ids.size;
      s.boarders = s.boarders.filter(b => !ids.has(b.id));
      e.time = -1;
    }
    for (const laser of s.lasers.filter(l => l.remaining <= 1e-8)) {
      const health = s.hull;
      boardingDamage(s, time, grace, dt);
      if (s.hull < health) {
        grace = time + 1.25;
        s.impactFlash = .25;
        s.impactSide = laser.side;
      }
    }
    s.lasers = s.lasers.filter(l => l.remaining > 1e-8);
    if (s.hull <= 0)
      break;
    for (const b of s.boarders)
      if (b.remaining <= 1e-8) {
        if (b.phase === 'warning') {
          b.phase = 'exposed';
          b.remaining = tuning.attackTime * BOARDING_DEPTHS[b.depth].attackScale;
        }
        else if (b.phase === 'exposed') {
          const duration = BOARDING_DEPTHS[b.depth].laserTime;
          s.lasers.push({ id: s.nextId++, x: b.x, y: b.y, side: b.slot % 2, duration, remaining: duration });
          b.phase = 'relocating';
          b.remaining = BOARDING_RELOCATION_TIME;
        }
        else {
          b.depth = Math.min(2, b.depth + 1);
          Object.assign(b, boardingCover(b.slot, b.depth));
          b.phase = 'warning';
          b.remaining = BOARDING_COVER_WARNING;
        }
      }
  }
  if (s.hull <= 0)
    return;
  s.spawnIn -= dt;
  while (s.spawnIn <= 0) {
    const start = Math.floor(random() * BOARDING_INTERIOR_SLOTS.length);
    const slot = s.boarders.length < BOARDING_INTERIOR_SLOTS.length
      ? BOARDING_INTERIOR_SLOTS.map((_, i) => BOARDING_INTERIOR_SLOTS[(start + i) % BOARDING_INTERIOR_SLOTS.length]).find(slot => !s.boarders.some(b => b.slot === slot))
      : undefined;
    if (slot !== undefined)
      s.boarders.push({ id: s.nextId++, ...boardingCover(slot, 0), depth: 0, slot, phase: 'warning', remaining: BOARDING_COVER_WARNING });
    s.spawnIn += tuning.boarderEvery;
  }
}
function recordBoardingInterception(s: BoardingState, id: number) {
  const pod = s.pods.find(p => p.id === id)!;
  s.intercepted++;
  if (pod.kind === 'shuttle')
    s.shuttlesIntercepted++;
  else
    s.probesIntercepted++;
}
type BoardingMotionSegment = {
  start: number;
  end: number;
  from: {
    x: number;
    y: number;
  };
  to: {
    x: number;
    y: number;
  };
};
function boardingCarrierPosition(carrier: BoardingCarrier, phase: number) {
  const closeness = phase < BOARDING_WARNING ? 0 : phase < 4 ? (phase - BOARDING_WARNING) / (4 - BOARDING_WARNING)
    : phase < 6 ? 1 : phase < 9 ? (9 - phase) / 3 : 0;
  const staging = carrier.cycle % 2 ? 120 : 360;
  return { x: phase < 9 ? carrier.startX + (carrier.targetX - carrier.startX) * closeness
      : carrier.startX + (staging - carrier.startX) * (phase - 9) / 3, y: 500 - closeness * 250 };
}
/** Complete each phase before changing clocks. One carrier owns all segments, including shared endpoints. */
function advanceBoardingCarrier(s: BoardingState, oldTime: number, dt: number): BoardingMotionSegment[] {
  const carrier = s.carrier, segments: BoardingMotionSegment[] = [];
  const beginCycle = (cycle: number, time: number) => {
    carrier.cycle = cycle;
    carrier.startX = carrier.x;
    carrier.targetX = Math.max(80, Math.min(400, automaticShipX(time + 4) + (cycle % 2 ? -45 : 45)));
  };
  const initialCycle = Math.floor(oldTime / BOARDING_CYCLE);
  if (carrier.cycle !== initialCycle)
    beginCycle(initialCycle, initialCycle * BOARDING_CYCLE);
  let cursor = oldTime;
  while (cursor < s.elapsed) {
    const base = carrier.cycle * BOARDING_CYCLE, cycleEnd = base + BOARDING_CYCLE;
    const boundary = [BOARDING_WARNING, 4, 6, 9, BOARDING_CYCLE].map(p => base + p).find(t => t > cursor + 1e-9) ?? cycleEnd;
    const end = Math.min(s.elapsed, boundary);
    const from = { x: carrier.x, y: carrier.y }, to = boardingCarrierPosition(carrier, end - base);
    segments.push({ start: Math.max(0, Math.min(dt, cursor - oldTime)), end: Math.max(0, Math.min(dt, end - oldTime)), from, to });
    Object.assign(carrier, to);
    cursor = end;
    if (cursor === cycleEnd)
      beginCycle(carrier.cycle + 1, cycleEnd);
  }
  return segments;
}
/** Bounded stepping; all collision events are ordered by their actual contact time. */
export function stepBoarding(s: BoardingState, config: FlightConfig, input: BoardingInput, dt: number, random: () => number = Math.random): void {
  if (s.finished)
    return;
  dt = Math.min(Math.max(dt, 0), .05, DURATION - s.elapsed);
  if (!Number.isFinite(dt) || dt <= 0)
    return;
  const band = difficultyFor(config.total), oldGrace = s.grace;
  s.grace = Math.max(0, s.grace - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.beamTime = Math.max(0, s.beamTime - dt);
  s.impactFlash = Math.max(0, s.impactFlash - dt);
  s.hitFlash = Math.max(0, s.hitFlash - dt);
  for (const pod of s.pods)
    pod.hitFlash = Math.max(0, pod.hitFlash - dt);
  if (s.role === 'Life Support') {
    stepBoardingInterior(s, config, input, dt, random, oldGrace);
    s.elapsed = Math.min(DURATION, s.elapsed + dt);
    s.finished = s.hull <= 0 || s.elapsed >= DURATION;
    s.endReason = s.finished ? s.hull <= 0 ? 'hull' : 'time' : null;
    return;
  }
  // Fire/release at the displayed position before automatic flight advances.
  if (s.role === 'Gunner') {
    boardingAim(s, input, dt);
    if (input.firing && s.cooldown <= 0) {
      s.shots++;
      s.cooldown = BOARDING_TUNING[band].fireEvery * (config.naturalOne ? 2 : 1);
      s.beamTime = .09;
      s.beamX = s.crosshairX;
      s.beamY = s.crosshairY;
      const targets = [...s.pods.map(p => ({ ...p, carrier: false })), ...(s.carrier.hp > 0 ? [{ ...s.carrier, id: 0, radius: BOARDING_CARRIER_RADIUS, carrier: true }] : [])]
        .map(p => {
          const pose = boardingTurretPose(p, p.radius);
          return { id: p.id, carrier: p.carrier, pose, distance: Math.hypot(pose.x - s.crosshairX, pose.y - s.crosshairY) };
        })
        .filter(p => p.distance <= p.pose.aimRadius + 1e-9)
        .sort((a, b) => a.distance - b.distance || Number(a.carrier) - Number(b.carrier) || a.id - b.id);
      const target = targets[0];
      if (target?.carrier) {
        damageCarrier(s, s.elapsed);
        if (s.finished)
          return;
      } else if (target) {
        const pod = s.pods.find(p => p.id === target.id)!;
        pod.hp--;
        pod.hitFlash = .15;
        s.hitFlash = .15;
        s.hitX = target.pose.x;
        s.hitY = target.pose.y;
        if (pod.hp <= 0) {
          recordBoardingInterception(s, pod.id);
          s.pods = s.pods.filter(p => p.id !== pod.id);
        }
      }
    }
  }
  if (s.role === 'Bomber') {
    const mine = prepareAftMine(s, { ...input, placing: !!input.placing }, dt, s.cooldown <= 0, boardingBlastRadius(config), BOARDING_MINE_LIFETIME);
    if (mine) {
      s.mines.push(mine);
      s.minesPlaced++;
      s.cooldown = BOARDING_MINE_COOLDOWN;
    }
  }
  s.explosions = s.explosions.map(e => ({ ...e, remaining: e.remaining - dt })).filter(e => e.remaining > 0);
  const oldTime = s.elapsed, oldCarrier = { x: s.carrier.x, y: s.carrier.y };
  s.elapsed = Math.min(DURATION, s.elapsed + dt);
  // Snap arithmetic roundoff at cycle endpoints, not legitimate fractional travel time.
  const nearestCycle = Math.round(s.elapsed / BOARDING_CYCLE) * BOARDING_CYCLE;
  if (Math.abs(s.elapsed - nearestCycle) < 1e-9)
    s.elapsed = nearestCycle;
  s.x = automaticShipX(s.elapsed);
  const carrierMotion = advanceBoardingCarrier(s, oldTime, dt);
  type Path = {
    segments?: BoardingMotionSegment[];
    id: number;
    radius: number;
    from: {
      x: number;
      y: number;
    };
    to: {
      x: number;
      y: number;
    };
    end: number;
    start: number;
    carrier: boolean;
  };
  const paths: Path[] = s.pods.map(p => {
    const from = { x: p.x, y: p.y };
    const start = Math.min(dt, p.warningRemaining);
    p.warningRemaining = Math.max(0, p.warningRemaining - dt);
    const moving = dt - start;
    p.x += p.vx * moving;
    p.y += p.vy * moving;
    const crossing = p.vy < 0 ? Math.max(0, Math.min(dt, start + (BOARDING_LINE + p.radius - from.y) / p.vy)) : dt;
    return { id: p.id, radius: p.radius, from, to: { x: p.x, y: p.y }, start, end: crossing, carrier: false };
  });
  if (s.carrier.hp > 0)
    paths.push({ id: 0, radius: BOARDING_CARRIER_RADIUS, from: oldCarrier, to: { x: s.carrier.x, y: s.carrier.y }, segments: carrierMotion, start: 0, end: dt, carrier: true });
  const at = (p: Path, t: number) => {
    if (p.segments?.length) {
      const segment = p.segments.find(segment => t <= segment.end) ?? p.segments.at(-1)!;
      const fraction = segment.end > segment.start ? Math.max(0, Math.min(1, (t - segment.start) / (segment.end - segment.start))) : 0;
      return { x: segment.from.x + (segment.to.x - segment.from.x) * fraction, y: segment.from.y + (segment.to.y - segment.from.y) * fraction };
    }
    const fraction = dt > p.start ? Math.max(0, (t - p.start) / (dt - p.start)) : 0;
    return { x: p.from.x + (p.to.x - p.from.x) * fraction, y: p.from.y + (p.to.y - p.from.y) * fraction };
  };
  const spans = (path: Path, begin: number, end: number) => {
    const cuts = [begin, ...(path.segments ? path.segments.map(segment => segment.end) : [path.start]).filter(t => t > begin && t < end), end];
    return cuts.slice(1).map((finish, i) => ({ begin: cuts[i], finish }));
  };
  type Event = {
    time: number;
    kind: 'mine' | 'breach';
    path: Path;
    mine?: SpaceBomberMine;
    x?: number;
    y?: number;
  };
  const events: Event[] = [];
  for (const path of paths) {
    if (!path.carrier && path.to.y - path.radius <= BOARDING_LINE)
      events.push({ time: path.end, kind: 'breach', path });
  }
  for (const mine of s.mines) {
    const start = { x: mine.x, y: mine.y }, flight = mine.flight, life = mine.expiresIn;
    const armedAt = flight ? flight.remaining : Math.max(0, mine.armIn);
    const driftOrigin = flight ? { x: flight.targetX, y: flight.targetY } : start;
    const driftAge = mine.driftAge ?? 0;
    const sway = (age: number) => BOARDING_MINE_SWAY * Math.sin(age * BOARDING_MINE_SWAY_RATE);
    const mineAt = (t: number) => {
      if (flight && t < armedAt) {
        const progress = t / armedAt;
        return {
          x: start.x + (flight.targetX - start.x) * progress,
          y: start.y + (flight.targetY - start.y) * progress,
        };
      }
      const driftTime = Math.max(0, t - armedAt);
      return {
        x: driftOrigin.x + sway(driftAge + driftTime) - sway(driftAge),
        y: driftOrigin.y + BOARDING_MINE_DRIFT_SPEED * driftTime,
      };
    };
    // Sweep separately on each side of arming so a step cannot cut across the turn.
    const mineSpans = flight ? [[0, Math.min(dt, armedAt)], [armedAt, dt]] : [[armedAt, dt]];
    for (const path of paths)
      for (const [a, b] of mineSpans) {
        const end = Math.min(b, path.end, life);
        if (a > end || a >= life)
          continue;
        for (const { begin, finish } of spans(path, a, end)) {
          const m0 = mineAt(begin), m1 = mineAt(finish), p0 = at(path, begin), p1 = at(path, finish);
          const t = circleEntry(p0.x - m0.x, p0.y - m0.y, p1.x - p0.x - m1.x + m0.x, p1.y - p0.y - m1.y + m0.y, path.radius + 8);
          if (t !== null) {
            const time = begin + t * (finish - begin);
            if (time < life)
              events.push({ time, kind: 'mine', path, mine,
                x: m0.x + (m1.x - m0.x) * t, y: m0.y + (m1.y - m0.y) * t });
          }
        }
      }
    Object.assign(mine, mineAt(dt));
    mine.driftAge = driftAge + Math.max(0, dt - armedAt);
    mine.expiresIn -= dt;
    mine.armIn = Math.max(0, armedAt - dt);
    if (flight) {
      flight.remaining = mine.armIn;
      if (flight.remaining <= 1e-9) {
        mine.armIn = 0;
        delete mine.flight;
      }
    }
  }
  events.sort((a, b) => a.time - b.time || Number(a.kind !== 'mine') - Number(b.kind !== 'mine') || (a.mine?.id ?? 0) - (b.mine?.id ?? 0) || a.path.id - b.path.id);
  const removed = new Set<number>(), spent = new Set<number>();
  let grace = oldGrace;
  for (const e of events) {
    if (s.hull <= 0)
      break;
    if (e.path.carrier ? s.carrier.hp <= 0 : removed.has(e.path.id))
      continue;
    if (e.kind === 'mine') {
      const mine = e.mine!;
      if (spent.has(mine.id))
        continue;
      spent.add(mine.id);
      s.explosions.push({ x: e.x!, y: e.y!, radius: mine.blastRadius, remaining: .28 - (dt - e.time) });
      for (const p of paths) {
        if (e.time > p.end || (p.carrier ? s.carrier.hp <= 0 : removed.has(p.id)))
          continue;
        const point = at(p, e.time);
        if (p === e.path || Math.hypot(point.x - e.x!, point.y - e.y!) <= mine.blastRadius + 1e-9) {
          if (p.carrier)
            damageCarrier(s, Math.min(DURATION, oldTime + e.time));
          else {
            removed.add(p.id);
            recordBoardingInterception(s, p.id);
          }
        }
      }
      // Credit the whole winning blast before stopping the event queue.
      if (s.finished)
        break;
    }
    else {
      if (!e.path.carrier)
        removed.add(e.path.id);
      s.breaches++;
      const hullBefore = s.hull;
      boardingDamage(s, e.time, grace, dt);
      if (s.role === 'Gunner' && s.hull < hullBefore)
        s.impactFlash = BOARDING_GUNNER_IMPACT_FLASH - (dt - e.time);
      if (e.time >= grace)
        grace = e.time + 1.25;
    }
  }
  s.pods = s.pods.filter(p => !removed.has(p.id) && p.y > -40 && p.y < HEIGHT + 60 && p.x > -60 && p.x < WIDTH + 60);
  s.mines = s.mines.filter(m => !spent.has(m.id) && m.expiresIn > 0);
  if (s.finished)
    return;
  // Newly launched pods start moving on the following step, never teleport into contact.
  if (s.carrier.hp > 0 && s.hull > 0) {
    s.spawnIn -= dt;
    while (s.spawnIn <= 0) {
      const flight = BOARDING_DEFENSE_TUNING[band];
      const kind = random() < .8 ? 'probe' : 'shuttle', radius = kind === 'probe' ? 12 : 18, hp = kind === 'probe' ? 1 : 2;
      const port = s.launchedCraft++ % 2 ? 1 : -1;
      const x = s.carrier.x + port * 28, y = s.carrier.y - 45;
      const speed = flight.podSpeed * (kind === 'shuttle' ? .75 : 1);
      const intercept = Math.hypot(x - s.x, y - s.y) / speed + BOARDING_LAUNCH_WARNING;
      const offset = (random() - .5) * 80;
      const targetX = Math.max(22, Math.min(458, automaticShipX(s.elapsed + intercept) + offset));
      const dx = targetX - x, dy = s.y - y, length = Math.max(1, Math.hypot(dx, dy));
      let vx = dx / length * speed, vy = dy / length * speed;
      if (vy < 0) {
        const maxVertical = Math.max(0, y - radius - BOARDING_LINE) / BOARDING_MIN_FLIGHT;
        const scale = Math.min(1, maxVertical / -vy);
        vx *= scale;
        vy *= scale;
      }
      s.pods.push({ id: s.nextId++, kind, hp, maxHp: hp, x, y, vx, vy, radius, warningRemaining: BOARDING_LAUNCH_WARNING, hitFlash: 0 });
      s.spawnIn += flight.launchEvery;
    }
  }
  s.finished = s.hull <= 0 || s.elapsed >= DURATION;
  s.endReason = s.finished ? s.hull <= 0 ? 'hull' : 'time' : null;
}

export const BOARDING_PILOT_FORWARD_SPEED = 150;
export const BOARDING_PILOT_ATTACK_WARNING = .35;
const COCKPIT_ATTACK_FLIGHT = .65;
const COCKPIT_RADIUS: Record<Difficulty, number> = { Hard: 46, Medium: 56, Easy: 66, 'Very Easy': 76 };
const COCKPIT_ROUTE_HAZARDS: Record<Difficulty, number> = { Hard: 7, Medium: 6, Easy: 5, 'Very Easy': 4 };
const COCKPIT_COURSE = [
  [0, 0], [-90, 0], [-25, -80], [95, -60], [70, 70],
  [-55, 85], [-115, -10], [10, -100], [110, -45], [90, 75],
  [-20, 100], [-110, 25], [-75, -85], [60, -65], [0, 0],
];
const COCKPIT_DETOURS = [
  { time: 10, kind: 'bonus', x: 365, y: 165, asteroid: [400, 115], junk: [420, 200], shape: 'rib', tilt: -.4 },
  { time: 34, kind: 'bonus', x: 420, y: 340, asteroid: [445, 290], junk: [460, 390], shape: 'panel', tilt: .6 },
  { time: 54, kind: 'bonus', x: 100, y: 365, asteroid: [50, 320], junk: [57, 402], shape: 'antenna', tilt: -.85 },
] as const;
const COCKPIT_EPSILON = 1e-9;

interface CockpitObject {
  x: number;
  y: number;
  time: number;
  radius: number;
}
interface CockpitRing extends CockpitObject {
  kind: 'required' | 'bonus' | 'repair';
  tilt?: number;
}
interface CockpitDebris extends CockpitObject {
  kind: 'asteroid' | 'junk';
  shape?: 'rib' | 'panel' | 'antenna';
}
type CockpitWaypoint = Pick<CockpitObject, 'x' | 'y' | 'time'>;
interface CockpitAttack extends CockpitObject {
  kind: 'missile' | 'probe';
  launchAt: number;
  offsetX: number;
}

export function boardingPilotAttackPosition(attack: CockpitAttack, elapsed: number) {
  const timeToPlane = attack.time - Math.max(elapsed, attack.launchAt);
  const speed = attack.kind === 'missile' ? 320 : 240;
  return {
    x: attack.x + attack.offsetX * timeToPlane / COCKPIT_ATTACK_FLIGHT,
    y: attack.y,
    z: timeToPlane * speed,
  };
}

export interface BoardingPilotState {
  x: number;
  y: number;
  elapsed: number;
  hull: number;
  protectedUntil: number;
  rings: CockpitRing[];
  debris: CockpitDebris[];
  attack: CockpitAttack | null;
  cleared: number;
  misses: number;
  bonuses: number;
  repairs: number;
  feedback: { text: string; danger: boolean; until: number } | null;
  endReason: 'complete' | 'hull' | null;
}

function addCockpitField(rings: CockpitRing[], debris: CockpitDebris[], band: Difficulty, random: () => number) {
  const required = rings.filter(ring => ring.kind === 'required');
  const gaps = required.slice(1).map((to, i) => ({ from: required[i], to, i }));
  // Only block full-length gaps without a salvage or repair fork.
  const eligible = gaps.filter(({ from, to }) => to.time - from.time === 4 &&
    !rings.some(ring => ring.time > from.time && ring.time < to.time));
  const sample = <T>(items: T[], count: number) => {
    const pool = [...items];
    return Array.from({ length: count }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
  };
  const count = COCKPIT_ROUTE_HAZARDS[band];
  const blocked = [
    ...sample(eligible.filter(gap => gap.from.time < 28), Math.ceil(count / 2)),
    ...sample(eligible.filter(gap => gap.from.time >= 28), Math.floor(count / 2)),
  ];
  const makeHazard = (point: CockpitWaypoint): CockpitDebris => {
    const radius = 18 + 9 * random();
    const shapes = ['rib', 'panel', 'antenna'] as const;
    return random() < .55 ? { ...point, radius, kind: 'asteroid' }
      : { ...point, radius, kind: 'junk', shape: shapes[Math.floor(random() * shapes.length)] };
  };
  const dodges: CockpitWaypoint[] = [];
  for (const { from, to, i } of blocked) {
    const fraction = .44 + .12 * random();
    const dx = to.x - from.x, dy = to.y - from.y;
    const point = { x: from.x + dx * fraction, y: from.y + dy * fraction,
      time: from.time + (to.time - from.time) * fraction };
    const offset = (i % 2 ? -66 : 66) / Math.hypot(dx, dy);
    debris.push(makeHazard(point));
    dodges.push({ x: point.x - dy * offset, y: point.y + dx * offset, time: point.time });
  }
  const routeSegments = [required, rings].flatMap(course => {
    const route = [...course, ...dodges].sort((a, b) => a.time - b.time);
    return route.slice(1).map((to, i) => ({ from: route[i], to }));
  });
  // The same 3D sweep as a hull contact, padded to leave room for imperfect steering.
  const crossesRoute = (rock: CockpitDebris) => routeSegments.some(({ from, to }) => {
    const clearance = rock.radius + PILOT_RADIUS + 8;
    const z = (from.time - rock.time) * BOARDING_PILOT_FORWARD_SPEED;
    const dz = (to.time - from.time) * BOARDING_PILOT_FORWARD_SPEED;
    return z <= clearance && z + dz >= -clearance &&
      sphereEntry(from.x - rock.x, from.y - rock.y, z, to.x - from.x, to.y - from.y, dz, clearance) !== null;
  });
  for (const { from, to } of sample(gaps.filter(gap => !blocked.includes(gap)), 7)) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const rock = makeHazard({ x: 44 + random() * (WIDTH - 88), y: 55 + random() * (HEIGHT - 145),
        time: from.time + .65 + random() * (to.time - from.time - 1.3) });
      if (debris.some(other => Math.abs(other.time - rock.time) < .7) || crossesRoute(rock)) continue;
      if (rings.some(ring => Math.hypot(ring.x - rock.x, ring.y - rock.y,
        (ring.time - rock.time) * BOARDING_PILOT_FORWARD_SPEED) < ring.radius + rock.radius + PILOT_RADIUS + 8)) continue;
      debris.push(rock);
      break;
    }
  }
}

// A fresh seed for normal starts, or a retained seed to compare both views of one course.
export function pilotCourseRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let hash = Math.imul(state ^ (state >>> 15), state | 1);
    hash ^= hash + Math.imul(hash ^ (hash >>> 7), hash | 61);
    return ((hash ^ (hash >>> 14)) >>> 0) / 0x100000000;
  };
}

export function createBoardingPilot(config: FlightConfig, random: () => number = Math.random): BoardingPilotState {
  const x = WIDTH / 2, y = HEIGHT / 2;
  const band = difficultyFor(config.total);
  const radius = COCKPIT_RADIUS[band];
  const rings: CockpitRing[] = COCKPIT_COURSE.map(([dx, dy], i) => ({
    x: x + dx, y: y + dy, time: i === COCKPIT_COURSE.length - 1 ? 58 : (i + 1) * 4, radius, kind: 'required',
  }));
  const debris: CockpitDebris[] = [];
  for (const { time, kind, x, y, asteroid, junk, shape, tilt } of COCKPIT_DETOURS) {
    rings.push({ x, y, time, radius: 31, kind, tilt });
    debris.push(
      { x: asteroid[0], y: asteroid[1], time, radius: 24, kind: 'asteroid' },
      { x: junk[0], y: junk[1], time, radius: 24, kind: 'junk', shape },
    );
  }
  for (const time of [22, 46]) {
    const before = rings[Math.floor(time / 4) - 1], after = rings[Math.floor(time / 4)];
    const detour = { x: (before.x + after.x) / 2, y: (before.y + after.y) / 2 - 137, time };
    rings.push({ ...detour, radius: 31, kind: 'repair' });
    debris.push(
      { ...detour, x: detour.x - 53, radius: 24, kind: 'asteroid' },
      { ...detour, x: detour.x + 53, radius: 24, kind: 'junk' },
    );
  }
  rings.sort((a, b) => a.time - b.time);
  addCockpitField(rings, debris, band, random);
  return { x, y, elapsed: 0, hull: 3, protectedUntil: 0, rings, debris, attack: null,
    cleared: 0, misses: 0, bonuses: 0, repairs: 0, feedback: null, endReason: null };
}

export function stepBoardingPilot(s: BoardingPilotState, config: FlightConfig, input: { x: number; y: number }, dt: number) {
  if (s.endReason || !Number.isFinite(dt) || dt <= 0) return;
  const start = s.elapsed;
  const next = start + Math.min(dt, .05);
  const until = next >= DURATION - COCKPIT_EPSILON ? DURATION : next;
  const span = until - start;
  const speed = BOARDING_TUNING[difficultyFor(config.total)].moveSpeed * (config.naturalOne ? ENGINE_MULTIPLIER : 1);
  const magnitude = Math.max(1, Math.hypot(input.x, input.y));
  const vx = input.x * speed / magnitude, vy = input.y * speed / magnitude;
  const position = (time: number) => ({
    x: Math.max(22, Math.min(WIDTH - 22, s.x + vx * time)),
    y: Math.max(22, Math.min(HEIGHT - 22, s.y + vy * time)),
  });
  // Clamp each axis at its actual wall-crossing time so contact stays independent of frame size.
  const wallX = ((vx > 0 ? WIDTH - 22 : 22) - s.x) / vx;
  const wallY = ((vy > 0 ? HEIGHT - 22 : 22) - s.y) / vy;
  const cuts = [0, ...[wallX, wallY].filter(t => t > 0 && t < span).sort((a, b) => a - b), span];
  type Hazard = CockpitDebris | CockpitAttack;
  type Event = { time: number; hazard: Hazard } | { time: number; ring: CockpitRing };
  const events: Event[] = [];
  const hazards: Hazard[] = s.attack ? [...s.debris, s.attack] : s.debris;
  for (const hazard of hazards) {
    const radius = hazard.radius + PILOT_RADIUS;
    const attacking = 'launchAt' in hazard;
    const activeFrom = attacking ? Math.max(0, hazard.launchAt - start) : 0;
    if (activeFrom >= span) continue;
    const hazardPosition = (time: number) => attacking
      ? boardingPilotAttackPosition(hazard, start + time)
      : { x: hazard.x, y: hazard.y, z: (hazard.time - start - time) * BOARDING_PILOT_FORWARD_SPEED };
    if (hazardPosition(activeFrom).z < -radius || hazardPosition(span).z > radius) continue;
    for (let i = 1; i < cuts.length; i++) {
      const a = Math.max(cuts[i - 1], activeFrom), b = cuts[i];
      if (a >= b) continue;
      const from = position(a), to = position(b);
      const incoming = hazardPosition(a), outgoing = hazardPosition(b);
      const dx = from.x - incoming.x, dy = from.y - incoming.y;
      const hit = sphereEntry(dx, dy, -incoming.z, to.x - outgoing.x - dx, to.y - outgoing.y - dy,
        incoming.z - outgoing.z, radius);
      if (hit !== null) {
        events.push({ time: a + hit * (b - a), hazard });
        break;
      }
    }
  }
  for (const ring of s.rings) {
    if (ring.time > until + COCKPIT_EPSILON) break;
    events.push({ time: Math.max(0, Math.min(span, ring.time - start)), ring });
  }
  events.sort((a, b) => Math.abs(a.time - b.time) > COCKPIT_EPSILON
    ? a.time - b.time : Number('ring' in a) - Number('ring' in b));

  const feedback = (text: string, time: number, danger = false) => {
    if (danger || !s.feedback?.danger || s.feedback.until <= time) {
      s.feedback = { text, danger, until: time + .85 };
    }
  };
  let travel = span;
  for (const event of events) {
    const at = start + event.time;
    if ('hazard' in event) {
      const { hazard } = event;
      if ('launchAt' in hazard) s.attack = null;
      else s.debris = s.debris.filter(rock => rock !== hazard);
      if (at + COCKPIT_EPSILON >= s.protectedUntil) {
        s.hull--;
        s.protectedUntil = at + 1.25;
        const hitName = hazard.kind === 'junk' ? 'WRECKAGE' : hazard.kind.toUpperCase();
        feedback(`${hitName} IMPACT`, at, true);
        if (s.hull === 0) s.endReason = 'hull';
      }
    } else {
      const { ring } = event, point = position(event.time);
      const inside = Math.hypot(point.x - ring.x, point.y - ring.y) <= ring.radius + COCKPIT_EPSILON;
      s.rings.shift();
      if (ring.kind === 'required') {
        if (inside) {
          s.cleared++;
          feedback('RING CLEARED', at);
        } else {
          s.misses++;
          const kind = s.misses % 2 ? 'missile' : 'probe';
          const launchAt = at + BOARDING_PILOT_ATTACK_WARNING;
          s.attack = {
            ...point, kind, launchAt, time: launchAt + COCKPIT_ATTACK_FLIGHT,
            offsetX: point.x < WIDTH / 2 ? 110 : -110, radius: kind === 'missile' ? 10 : 16,
          };
        }
      } else if (inside && ring.kind === 'bonus') {
        s.bonuses++;
        feedback('BONUS +50', at);
      } else if (inside) {
        if (s.hull < 3) {
          s.hull++;
          s.repairs++;
          feedback('HULL RESTORED', at);
        } else {
          feedback('HULL FULL', at);
        }
      }
    }
    if (s.endReason) {
      travel = event.time;
      break;
    }
  }

  Object.assign(s, position(travel));
  s.elapsed = start + travel;
  s.debris = s.debris.filter(rock => (s.elapsed - rock.time) * BOARDING_PILOT_FORWARD_SPEED <= rock.radius + PILOT_RADIUS);
  if (s.attack && boardingPilotAttackPosition(s.attack, s.elapsed).z < -(s.attack.radius + PILOT_RADIUS)) {
    s.attack = null;
  }
  if (!s.endReason && until === DURATION) s.endReason = 'complete';
}

// Both renderers integrate the same active frame, in bounded simulation steps.
export function advanceBoardingPilotFrame(s: BoardingPilotState, config: FlightConfig,
  readInput: (x: number, y: number) => { x: number; y: number }, milliseconds: number) {
  for (let offset = 0; offset < milliseconds && !s.endReason; offset += 50) {
    stepBoardingPilot(s, config, readInput(s.x, s.y), Math.min(50, milliseconds - offset) / 1000);
  }
}

export function boardingPilotScore(s: BoardingPilotState) {
  return s.cleared * 100 + s.bonuses * 50;
}

export function boardingPilotOutcome(s: BoardingPilotState) {
  return s.endReason === 'hull' ? 'Hull depleted.' : 'Escape course complete.';
}

export function boardingPilotResultText(config: FlightConfig, s: BoardingPilotState) {
  const points = boardingPilotScore(s);
  return ['Galaxy Grown — Boarding Party / Pilot',
    `Check total: ${config.total} • Difficulty: ${difficultyFor(config.total)}`,
    `Natural 1: ${config.naturalOne ? 'Yes — overloaded engine (60% strafe speed)' : 'No'}`,
    `Score: ${points} • Time: ${s.elapsed.toFixed(1)}s • Hull: ${s.hull}/3`,
    `Required rings cleared: ${s.cleared}/15 • Misses: ${s.misses} • Bonus rings: ${s.bonuses}/3 • Hull repaired: ${s.repairs}`,
    ratingReportText('boarding-pilot', points, s.endReason === 'hull'),
    boardingPilotOutcome(s), 'GM determines campaign outcome.'].join('\n');
}
