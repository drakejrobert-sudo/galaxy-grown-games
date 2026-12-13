import { ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry } from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { tank } from './definitions';
import { clamp, type Aquarium } from './rules';

// A single reusable model. Mirror in screen space so the eyes and teeth stay visible.
export function snapper(view: SpaceViewport) {
  const root = new Group(), jaw = new Group(), tail = new Group();
  const ball = view.own(new SphereGeometry(1, 24, 16));
  const spike = view.own(new ConeGeometry(1, 1, 6));
  const skin = view.own(new MeshStandardMaterial({ color: 0x9839e6, roughness: 0.5 }));
  const flat = (color: number) => view.own(new MeshBasicMaterial({ color }));
  const ink = flat(0x240f45), fire = flat(0xff477e), lime = flat(0xddff56), ivory = flat(0xfff8cf);
  function shape(parent: Group, geometry: typeof ball | typeof spike, mat: typeof skin | typeof ink,
    x: number, y: number, z: number, w: number, h: number, depth: number, angle = 0) {
    const m = new Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, depth);
    m.rotation.z = angle;
    parent.add(m);
  }
  root.add(tail, jaw);
  tail.position.x = -42;
  for (const side of [-1, 1]) {
    shape(tail, spike, skin, -13, side * 13, 0, 15, 42, 10, side > 0 ? 0.8 : 2.34);
  }
  for (let i = 0; i < 4; i++) {
    shape(root, spike, skin, -39 + i * 14, 24 + i * 4, 0, 13, 29, 11, 0.52);
    shape(root, ball, fire, -33 + i * 7, 6 + i * 2, 39, 2, 5, 1, -0.3);
  }
  shape(root, ball, skin, 0, 0, 0, 53, 41, 38);
  shape(root, ball, ink, 27, -12, 34, 33, 19, 6);
  shape(root, ball, fire, 29, -13, 40, 29, 14, 2);
  shape(root, ball, ink, 30, -11, 42, 27, 11, 2);
  shape(root, ball, ink, 13, 17, 38, 19, 13, 4, -0.42);
  shape(root, ball, lime, 14, 17, 42, 15, 9, 3, -0.42);
  shape(root, ball, ink, 19, 15, 45, 3, 8, 1);
  shape(root, ball, ivory, 15, 18, 47, 3, 3, 1);
  shape(jaw, ball, skin, 21, -31, 30, 34, 11, 12, 0.09);
  for (let i = 0; i < 5; i++) {
    shape(root, spike, ivory, 8 + 11 * i, -5, 47, 5, i % 2 ? 9 : 15, 2, Math.PI);
    shape(jaw, spike, ivory, 12 + 10 * i, -20, 47, 4, 10, 2);
  }
  view.scene.add(root);
  return (s: Aquarium) => {
    const e = s.enemy;
    root.visible = !!e;
    if (!e) return;
    const target = s.fish.find(f => f.id === e.target);
    const facing = target && target.x < e.x ? -1 : 1;
    const hit = clamp(1 - (s.time - e.hitAt) * 8, 0, 1);
    root.scale.x = facing;
    root.position.set(e.x - facing * hit * 10, tank.height - e.y, 100);
    skin.emissive.setRGB(hit, hit * 0.65, hit);
    tail.rotation.z = Math.sin(s.time * 12) * 0.38;
    jaw.rotation.z = -0.07 - 0.45 * clamp(1.3 - e.biteAt + s.time, 0, 1);
  };
}
