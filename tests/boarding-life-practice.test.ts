import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceBoardingLifePractice, BOARDING_AIRLOCK_TARGETS, BOARDING_LIFE_PRACTICE_DURATION,
  boardingAirlockTargetActive, createBoardingLifePractice, type BoardingState,
} from '../src/game/rules.ts';

const idle = { x: 0, y: 0, firing: false };

function waitUntil(state: BoardingState, condition: () => unknown) {
  while (!condition() && !state.finished) {
    advanceBoardingLifePractice(state, { first: idle, continued: idle }, 10);
  }
  assert.ok(condition());
}

function shoot(state: BoardingState, aimX: number, aimY: number) {
  advanceBoardingLifePractice(state, {
    first: { ...idle, firing: true, aimX, aimY }, continued: idle,
  }, 250);
}

function finish(state: BoardingState) {
  waitUntil(state, () => state.finished);
  assert.equal(state.elapsed, BOARDING_LIFE_PRACTICE_DURATION);
  assert.ok(state.nextId <= 3, 'the practice attempt never spawns a second boarder');
}

test('corridor practice resets from the same covered position and a covered shot is blocked', () => {
  const state = createBoardingLifePractice();
  const start = structuredClone(state);
  const covered = state.boarders[0];
  shoot(state, covered.x, covered.y);
  assert.equal(state.shots, 1);
  assert.equal(state.shotBoarders, 0);
  waitUntil(state, () => covered.phase === 'exposed');
  shoot(state, covered.x, covered.y);
  assert.equal(state.shotBoarders, 1);
  finish(state);
  assert.deepEqual(createBoardingLifePractice(), start);
});

test('a lit early switch ejects the boarder but its laser still arrives', () => {
  const state = createBoardingLifePractice();
  const target = BOARDING_AIRLOCK_TARGETS[0];
  waitUntil(state, () => boardingAirlockTargetActive(state, 0));
  shoot(state, target.x, target.y);
  assert.ok(state.airlocks[0].warning);
  assert.equal(state.airlocks[1].cooldown, 0);
  finish(state);
  assert.equal(state.ejected, 1);
  assert.equal(state.hull, 4);
});

test('a switch shot near the end of the lit window can open an empty bay', () => {
  const state = createBoardingLifePractice();
  const target = BOARDING_AIRLOCK_TARGETS[0];
  waitUntil(state, () => boardingAirlockTargetActive(state, 0) && state.boarders[0].remaining < .65);
  shoot(state, target.x, target.y);
  assert.ok(state.airlocks[0].cooldown > 0);
  finish(state);
  assert.equal(state.ejected, 0);
});
