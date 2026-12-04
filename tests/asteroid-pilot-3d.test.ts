import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import {
  advanceAsteroidPilotFrame, asteroidPilotSideWarning, createFlight, HEIGHT,
  pilotCourseRandom, resultText, stepFlight, WIDTH,
} from '../src/game/rules.ts';
import { asteroidPilotCamera, asteroidPilotPointer } from '../src/game/three/asteroid-pilot-scene.ts';

test('the tilted camera fits the whole playable field and pointer positions round-trip', () => {
  const camera = asteroidPilotCamera();
  const pointer = asteroidPilotPointer(camera);
  for (const x of [0, 18, WIDTH / 2, WIDTH - 18, WIDTH]) {
    for (const y of [0, 22, HEIGHT / 2, HEIGHT - 22, HEIGHT]) {
      const projected = new Vector3(x - WIDTH / 2, 0, y - HEIGHT / 2).project(camera);
      assert.ok(Math.abs(projected.x) < 0.98 && Math.abs(projected.y) < 0.98);
      const logical = pointer({ x: WIDTH * (1 + projected.x) / 2, y: HEIGHT * (1 - projected.y) / 2 });
      assert.ok(Math.abs(logical.x - x) < 1e-8 && Math.abs(logical.y - y) < 1e-8);
    }
  }
});

test('a side warning follows the asteroid until its collision circle enters the field', () => {
  for (const side of ['left', 'right'] as const) {
    const x = side === 'left' ? -21 : WIDTH + 21;
    const edge = side === 'left' ? 13 : WIDTH - 13;
    const asteroid = { side, x, y: 120, radius: 20, speed: 100 };
    assert.deepEqual(asteroidPilotSideWarning(asteroid), { side, x: edge, y: 120 });
    asteroid.y += 17;
    assert.equal(asteroidPilotSideWarning(asteroid)?.y, 137);
    asteroid.x += side === 'left' ? 1 : -1;
    assert.equal(asteroidPilotSideWarning(asteroid), undefined);
  }
});

test('seeded frame runs match bounded flight rules, including Natural 1 and the GM report', () => {
  for (const naturalOne of [false, true]) {
    const config = { total: 5, naturalOne };
    const actual = createFlight(), expected = createFlight();
    const actualRandom = pilotCourseRandom(147), expectedRandom = pilotCourseRandom(147);
    const steer = (x: number, y: number) => ({
      x: Math.sign(y < 420 ? 105 - x : 355 - x),
      y: y < 180 ? 1 : -0.45,
    });
    for (let frame = 0; frame < 1000 && !actual.finished; frame++) {
      const dt = [16, 45, 84, 250][frame % 4];
      advanceAsteroidPilotFrame(actual, config, steer, dt, actualRandom);
      for (let index = 0; index < Math.ceil(dt / 50) && !expected.finished; index++) {
        stepFlight(expected, config, steer(expected.x, expected.y), Math.min(50, dt - index * 50) / 1000, expectedRandom);
      }
    }
    assert.ok(actual.finished && actual.hits > 0);
    assert.deepEqual(actual, expected);
    assert.equal(resultText(config, actual), resultText(config, expected));
  }
});
