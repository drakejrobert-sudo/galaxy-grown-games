import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene, Vector3 } from 'three';
import type { SpaceViewport } from '../src/game/three/viewport.ts';
import { invasion, tank } from '../src/galactiquarium/definitions.ts';
import { createAquarium } from '../src/galactiquarium/rules.ts';
import { snapper } from '../src/galactiquarium/snapper.ts';

test('Snapper jaw tips meet at the bite point on either heading and reset after recoil', () => {
  const scene = new Scene();
  const pose = snapper({ scene, own: resource => resource } as SpaceViewport);
  const s = createAquarium(42);
  const tip = (name: string) => scene.getObjectByName(name)!.localToWorld(new Vector3(40, 0, 0));
  const gap = () => tip('upper jaw').distanceTo(tip('lower jaw'));
  for (const heading of [0.4, Math.PI, -2.2]) {
    s.enemy = { kind: 'snapper', phase: 'windup', phaseAt: 0, heading, x: 400, y: 200,
      target: 1, hp: 8, hitAt: -1, fireAt: 0, retreatAt: 30 };
    s.time = invasion.windup;
    pose(s);
    assert.ok(gap() > 30);
    s.enemy.phase = 'lunge';
    s.enemy.phaseAt = s.time;
    pose(s);
    assert.ok(gap() > 30);
    s.time += 0.1;
    s.enemy.phase = 'recoil';
    s.enemy.phaseAt = s.time;
    pose(s);
    assert.ok(gap() < 1e-6);
    const bite = tip('upper jaw');
    assert.ok(Math.abs(bite.x - (400 + invasion.jawOffset * Math.cos(heading))) < 1e-6);
    assert.ok(Math.abs(bite.y - (tank.height - 200 - invasion.jawOffset * Math.sin(heading))) < 1e-6);
    s.time += 0.25;
    pose(s);
    assert.ok(tip('upper jaw').distanceTo(bite) > 10);
    s.enemy = undefined;
    pose(s);
    assert.equal(scene.children[0].visible, false);
  }
});
