import { ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry } from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { invasion, tank } from './definitions';
import { clamp, type Aquarium } from './rules';

// A single reusable model. Mirror in screen space so the eyes and teeth stay visible.
export function snapper(view: SpaceViewport) {
  const root = new Group(), upper = new Group(), lower = new Group(), tail = new Group();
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
    return m;
  }
  root.add(tail, upper, lower);
  upper.position.set(16, -12, 0);
  lower.position.copy(upper.position);
  tail.position.x = -42;
  for (const side of [-1, 1]) {
    shape(tail, spike, skin, -13, side * 13, 0, 15, 42, 10, side > 0 ? 0.8 : 2.34);
  }
  for (let i = 0; i < 4; i++) {
    shape(root, spike, skin, -39 + i * 14, 24 + i * 4, 0, 13, 29, 11, 0.52);
    shape(root, ball, fire, -33 + i * 7, 6 + i * 2, 39, 2, 5, 1, -0.3);
  }
  shape(root, ball, skin, 0, 0, 0, 53, 41, 38);
  const cavity = shape(root, ball, ink, 37, -13, 39, 29, 11, 4);
  const gums = flat(0x8a2a78);
  const lip = flat(0xc16df4);
  shape(upper, ball, skin, 22, 7, 39, 28, 10, 9, -0.07);
  shape(upper, ball, lip, 25, 9, 46, 23, 5, 3, -0.08);
  shape(upper, ball, gums, 24, 2, 45, 24, 3.5, 3, -0.06);
  shape(lower, ball, skin, 23, -10, 39, 28, 9, 8, 0.10);
  shape(lower, ball, lip, 25, -11, 45, 24, 5, 4, 0.11);
  shape(lower, ball, gums, 25, -6, 46, 23, 3, 3, 0.08);
  shape(root, ball, ink, 13, 17, 38, 19, 13, 4, -0.42);
  shape(root, ball, lime, 14, 17, 42, 15, 9, 3, -0.42);
  shape(root, ball, ink, 19, 15, 45, 3, 8, 1);
  shape(root, ball, ivory, 15, 18, 47, 3, 3, 1);
  // Teeth sit inside the lip line and move with the hinge, not the head.
  for (const [x, h] of [[12, 5], [22, 6], [33, 8], [43, 6]])
    shape(upper, spike, ivory, x, 1.5 - h / 2, 48, 3.4, h, 2.7, Math.PI + 0.08);
  for (const [x, h] of [[17, 4], [28, 5], [39, 6]])
    shape(lower, spike, ivory, x, -6 + h / 2, 48, 2.8, h, 2.3, -0.08);
  shape(root, ball, skin, 8, -12, 49, 12, 11, 4);
  shape(upper, ball, ink, 39, 9, 49, 2.7, 1.7, 1.4);
  view.scene.add(root);
  return (s: Aquarium) => {
    const e = s.enemy;
    root.visible = e?.kind === 'snapper';
    if (e?.kind !== 'snapper') return;
    const facing = Math.cos(e.heading) < 0 ? -1 : 1;
    const hit = clamp(1 - (s.time - e.hitAt) * 8, 0, 1);
    const elapsed = s.time - e.phaseAt;
    const wind = clamp(elapsed / invasion.windup, 0, 1);
    const close = e.phase === 'recoil' ? Math.exp(-elapsed * 17) : 0;
    const open = e.phase === 'windup' ? wind * wind * (3 - 2 * wind)
      : e.phase === 'lunge' ? 1 - 0.35 * clamp(elapsed / invasion.lunge, 0, 1) : 0;
    const kick = 10 * hit + 11 * close;
    root.scale.x = facing;
    root.rotation.z = Math.atan2(-facing * Math.sin(e.heading), Math.abs(Math.cos(e.heading)));
    root.position.set(e.x - Math.cos(e.heading) * kick, tank.height - e.y + Math.sin(e.heading) * kick, 100);
    skin.emissive.setRGB(hit, hit * 0.65, hit);
    tail.rotation.z = Math.sin(s.time * (e.phase === 'lunge' ? 19 : 12)) * 0.32;
    cavity.scale.y = 8 + 13 * open;
    upper.rotation.z = 0.07 + 0.34 * open - 0.08 * close;
    lower.rotation.z = -0.03 - 0.56 * open + 0.07 * close;
  };
}
