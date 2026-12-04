import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  advanceSpaceBattlePilotFrame, createSpaceBattlePilot, pilotCourseRandom, spaceBattlePilotResultText,
  stepSpaceBattlePilot, type EnemyShot,
} from '../src/game/rules';
import { offscreenShotWarning } from '../src/game/three/space-shot-warning';

test('seeded cockpit and Classic steps match fuel, hull, scoring, and the report', () => {
  const input = (x: number, y: number) => ({ x: x < 200 ? 0.5 : -0.5, y: y > 460 ? -0.25 : 0 });
  for (const total of [5, 10, 15, 16]) {
    for (const naturalOne of [false, true]) {
      const config = { total, naturalOne };
      const cockpit = createSpaceBattlePilot();
      const classic = createSpaceBattlePilot();
      const cockpitRandom = pilotCourseRandom(148);
      const classicRandom = pilotCourseRandom(148);
      for (let frame = 0; !classic.finished; frame++) {
        const milliseconds = frame % 3 === 0 ? 85 : 16.67;
        advanceSpaceBattlePilotFrame(cockpit, config, input, milliseconds, cockpitRandom);
        for (let offset = 0; offset < milliseconds && !classic.finished; offset += 50) {
          stepSpaceBattlePilot(classic, config, input(classic.x, classic.y), Math.min(50, milliseconds - offset) / 1000, classicRandom);
        }
        assert.deepEqual(cockpit, classic);
      }
      assert.equal(spaceBattlePilotResultText(config, cockpit), spaceBattlePilotResultText(config, classic));
    }
  }
});

const player = { x: 240, y: 418, invulnerable: 0 };
const shot: EnemyShot = { x: 125, y: 418, vx: 180, vy: 0, radius: 5 };
const left = { x: -1.15, y: 0.2, inFront: true };

test('an imminent off-screen shot warns at the corresponding cockpit edge', () => {
  assert.equal(offscreenShotWarning(player, shot, left), 'left');
  assert.equal(offscreenShotWarning(player, shot, { ...left, x: -0.91, y: -0.88 }), 'left');
  assert.equal(offscreenShotWarning(player, { ...shot, x: 355, vx: -180 }, { ...left, x: 1.1 }), 'right');
  assert.equal(offscreenShotWarning(player, { ...shot, x: 240, y: 525, vx: 0, vy: -155 },
    { x: 0, y: 1.1, inFront: false }), 'bottom');
});

test('warnings clear on visibility, a missed approach, a pass or collision grace', () => {
  assert.equal(offscreenShotWarning(player, shot, { ...left, x: -0.6 }), null);
  assert.equal(offscreenShotWarning({ ...player, y: 360 }, shot, left), null);
  assert.equal(offscreenShotWarning(player, { ...shot, vx: -180 }, left), null);
  assert.equal(offscreenShotWarning(player, { ...shot, x: 40, vx: 155 }, left), null);
  assert.equal(offscreenShotWarning({ ...player, invulnerable: 0.8 }, shot, left), null);
});
