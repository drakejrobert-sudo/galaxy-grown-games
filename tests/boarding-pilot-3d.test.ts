import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as rules from '../src/game/rules.ts';

function source(file: string) {
  return ts.transpileModule(readFileSync(new URL(file, import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
  ).outputText;
}
const boardingPilotSource = source('../src/game/three/boarding-pilot.ts');
const flightSource = source('../src/game/three/flight.ts');

function mount(config: rules.FlightConfig, seed: number, steer: (x: number, y: number) => { x: number; y: number }) {
  const frames = new Map<number, (now: number) => void>();
  let sequence = 0;
  let attachments = 0;
  let disposals = 0;
  let interruptions = 0;
  let reports = 0;
  let paintState: rules.BoardingPilotState | undefined;
  const exports: { prepareBoardingPilot3d?: typeof import('../src/game/three/boarding-pilot.ts').prepareBoardingPilot3d } = {};
  const modules: Record<string, unknown> = {
    '../rules': rules,
    './viewport': { createSpaceViewport: () => ({ attach: () => attachments++, dispose: () => disposals++ }) },
    './pilot-scene': { createPilotScene: () => ({ paint: (state: rules.BoardingPilotState) => { paintState = state; } }) },
  };
  const globals = {
    require: (path: string) => modules[path],
    requestAnimationFrame: (callback: (now: number) => void) => { frames.set(++sequence, callback); return sequence; },
    cancelAnimationFrame: (id: number) => frames.delete(id),
  };
  modules['./flight'] = {};
  runInNewContext(flightSource, { ...globals, exports: modules['./flight'] });
  runInNewContext(boardingPilotSource, { ...globals, exports });
  const run = exports.prepareBoardingPilot3d!(config, seed, {
    readInput: steer,
    onStep: state => { if (state.endReason) reports++; },
    onTimingInterruption: () => interruptions++,
    onFailure: () => assert.fail('Unexpected renderer failure'),
  });
  return {
    run,
    tick(now: number) {
      const pending = [...frames.values()];
      frames.clear();
      for (const callback of pending) callback(now);
    },
    get state() { return paintState!; },
    get pending() { return frames.size; },
    get attachments() { return attachments; },
    get disposals() { return disposals; },
    get interruptions() { return interruptions; },
    get reports() { return reports; },
  };
}

test('3D runtime follows the same seeded course, bounded steps, and GM outcome as the Pilot rules', () => {
  for (const total of [5, 10, 15, 16]) for (const naturalOne of [true, false]) {
    const config = { total, naturalOne };
    const steer = (x: number, y: number) => ({ x: x < 161 ? 1 : -.6, y: y < 299 ? 1 : -.4 });
    const seed = 0x80000000;
    const harness = mount(config, seed, steer);
    const original = rules.createBoardingPilot(config, rules.pilotCourseRandom(seed));
    assert.deepEqual(harness.state, original);
    assert.notDeepEqual(original.debris, rules.createBoardingPilot(config, rules.pilotCourseRandom(seed + 1)).debris);
    harness.run.setActive(true);
    let time = 100;
    harness.tick(time);
    while (!original.endReason) {
      time += 100;
      harness.tick(time);
      for (let part = 0; part < 2 && !original.endReason; part++) {
        rules.stepBoardingPilot(original, config, steer(original.x, original.y), .05);
      }
    }
    assert.deepEqual(harness.state, original);
    assert.equal(rules.boardingPilotResultText(config, harness.state), rules.boardingPilotResultText(config, original));
    assert.equal(harness.reports, 1);
    assert.equal(harness.pending, 0);
    harness.run.dispose();
  }
});

test('3D pause, interruption, and idempotent disposal stop the animation loop', () => {
  const harness = mount({ total: 16, naturalOne: false }, 7, () => ({ x: 1, y: 0 }));
  harness.run.attach({} as HTMLElement);
  assert.equal(harness.attachments, 1);
  harness.run.setActive(true);
  harness.run.setActive(true);
  assert.equal(harness.pending, 1);
  harness.tick(1000);
  harness.tick(1250);
  assert.equal(harness.state.elapsed, .25);
  harness.tick(1501);
  assert.equal(harness.interruptions, 1);
  assert.equal(harness.pending, 0);
  harness.run.setActive(true);
  harness.tick(4000);
  assert.equal(harness.state.elapsed, .25);
  harness.run.setActive(false);
  harness.tick(4050);
  assert.equal(harness.state.elapsed, .25);
  harness.run.setActive(true);
  harness.run.dispose();
  harness.run.dispose();
  harness.run.setActive(true);
  assert.equal(harness.pending, 0);
  assert.equal(harness.disposals, 1);
});
