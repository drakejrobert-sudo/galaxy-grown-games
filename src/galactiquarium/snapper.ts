import {
  Color, ConeGeometry, ExtrudeGeometry, Float32BufferAttribute, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Shape, SphereGeometry, type BufferGeometry,
} from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { invasion, tank } from './definitions';
import { clamp, type Aquarium } from './rules';

// A narrow tail stock, high shoulders, dark back and pale throat. Bake the
// profile and coloration once so swimming only needs joint transforms.
function bodyGeometry() {
  const body = new SphereGeometry(1, 32, 20);
  const p = body.attributes.position, colors = [];
  const back = new Color(0x491298), flank = new Color(0xb437f4), throat = new Color(0xff9fe8);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const girth = 0.36 + 0.64 * Math.sin(Math.min(1, (x + 1) / 1.35) * Math.PI / 2) ** 2;
    p.setXYZ(i, 56 * x - 8, 5 + 45 * y * girth, 34 * p.getZ(i) * girth);
    const color = flank.clone().lerp(back, clamp(y * 1.25, 0, 1))
      .lerp(throat, clamp((-y - 0.36) * 1.9, 0, 1));
    colors.push(color.r, color.g, color.b);
  }
  body.setAttribute('color', new Float32BufferAttribute(colors, 3));
  body.computeVertexNormals();
  return body;
}

export function snapper(view: SpaceViewport) {
  const root = new Group();
  function joint(x: number, y: number, z: number) {
    const pivot = new Group();
    pivot.position.set(x, y, z);
    root.add(pivot);
    return pivot;
  }
  const ball = view.own(new SphereGeometry(1, 16, 10));
  const fang = view.own(new ConeGeometry(1, 1, 6));
  const skin = view.own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.52 }));
  const flat = (color: number) => view.own(new MeshBasicMaterial({ color }));
  const ink = flat(0x220c42), fire = flat(0xff508c), lime = flat(0xddff56), ivory = flat(0xfff8cf);
  const violet = flat(0x6f26ba), lip = flat(0xd076ff);
  function shape(parent: Group, geometry: BufferGeometry, mat: MeshBasicMaterial | MeshStandardMaterial,
    x: number, y: number, z: number, w = 1, h = 1, depth = 1, angle = 0) {
    const mesh = new Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, depth);
    mesh.rotation.z = angle;
    parent.add(mesh);
    return mesh;
  }
  function fin(parent: Group, points: number[][]) {
    const outline = new Shape();
    outline.moveTo(0, 0);
    for (const [x, y] of points) outline.lineTo(x, y);
    outline.closePath();
    const blade = view.own(new ExtrudeGeometry(outline, {
      depth: 2, bevelSize: 1, bevelThickness: 1, bevelSegments: 2,
    }));
    shape(parent, blade, violet, 0, 0, 0);
  }
  shape(root, view.own(bodyGeometry()), skin, 0, 0, 0);
  const tail = joint(-53, 5, 0), crest = joint(11, 38, 0), flipper = joint(-8, -6, 36);
  fin(tail, [[-35, 33], [-30, 13], [-20, 0], [-29, -11], [-36, -30], [5, -5], [5, 5]]);
  for (const side of [-1, 1])
    shape(tail, ball, fire, -20, side * 13, 4, 15, 2.6, 1, -side * 0.66);
  fin(crest, [[-22, 24], [-19, 12], [-41, 21], [-37, 9], [-57, 9], [-43, -25], [0, -16]]);
  shape(crest, ball, fire, -12, 9, 4, 13, 2, 1, -0.83);
  fin(flipper, [[-34, -7], [-24, -11], [-30, -19], [-10, -16], [2, -6]]);
  shape(flipper, ball, lip, -13, -7, 4, 13, 2, 1, 0.32);
  for (let i = 0; i < 3; i++) {
    shape(root, ball, ink, -20 + 8 * i, 12, 34, 3, 10, 1, -0.34);
    shape(root, ball, fire, -19 + 8 * i, 13, 35, 2, 8, 1, -0.34);
  }
  // Both jaw tips straddle the simulation's forward contact point.
  const hinge = invasion.jawOffset - 40;
  const upper = joint(hinge, 0, 40), lower = joint(hinge, 0, 40);
  upper.name = 'upper jaw';
  lower.name = 'lower jaw';
  const cavity = shape(root, ball, ink, hinge + 18, 0, 36, 23, 9, 1);
  for (const [jaw, side] of [[upper, 1], [lower, -1]] as const) {
    shape(jaw, ball, violet, 19, side * 10, 0, 30, 12, 4);
    shape(jaw, ball, lip, 24, side * 8, 4, 25, 6, 2);
    shape(jaw, ball, ink, 23, side * 3, 6, 24, 3, 1);
  }
  for (const [x, h] of [[9, 7], [20, 9], [31, 8], [42, 13]])
    shape(upper, fang, ivory, x, 4 - h / 2, 8, 4, h, 2, Math.PI + 0.1);
  for (const x of [14, 25, 36])
    shape(lower, fang, ivory, x, 0, 8, 3.5, 8, 2, -0.1);
  shape(root, ball, violet, 6, 0, 50, 11, 14, 2);
  shape(root, ball, ink, 13, 28, 51, 19, 12, 2, -0.39);
  shape(root, ball, lime, 14, 28, 53, 15, 8, 2, -0.39);
  shape(root, ball, ink, 19, 26, 55, 3, 8, 1);
  shape(root, ball, ivory, 15, 29, 56, 3, 3, 1);
  view.scene.add(root);

  return (s: Aquarium) => {
    const e = s.enemy;
    root.visible = e?.kind === 'snapper';
    if (e?.kind !== 'snapper') return;
    const facing = Math.cos(e.heading) < 0 ? -1 : 1;
    const hit = clamp(1 - (s.time - e.hitAt) * 8, 0, 1);
    const elapsed = s.time - e.phaseAt;
    const wind = clamp(elapsed / invasion.windup, 0, 1);
    const coil = e.phase === 'windup' ? wind * wind * (3 - 2 * wind) : 0;
    const thrust = elapsed / invasion.lunge;
    const brake = e.phase === 'recoil' ? Math.exp(-elapsed * 4) : 0;
    const open = e.phase === 'lunge' ? 1 - 0.28 * thrust : coil;
    // Snap shut on contact, then pull back. A missed lunge also recoils.
    const kick = e.phase === 'recoil' ? 14 * Math.sin(Math.min(1, elapsed * 2) * Math.PI) ** 2 : 0;
    root.scale.x = facing;
    root.rotation.z = Math.atan2(-facing * Math.sin(e.heading), Math.abs(Math.cos(e.heading)));
    root.position.set(e.x - Math.cos(e.heading) * kick, tank.height - e.y + Math.sin(e.heading) * kick, 100);
    skin.emissive.setRGB(hit, hit * 0.65, hit);
    const beat = Math.sin(s.time * 11);
    tail.rotation.z = e.phase === 'lunge' ? 0.58 * Math.cos(thrust * Math.PI * 2.5)
      : 0.58 * coil + 0.24 * beat * (1 - coil);
    tail.rotation.y = 0.42 * Math.cos(s.time * 11) * (1 - open);
    flipper.rotation.z = 0.22 * beat * (1 - open) - 0.38 * open + 0.78 * brake;
    crest.rotation.z = 0.24 * open - 0.14 * brake;
    cavity.scale.y = 9 + 15 * open;
    cavity.position.y = -3 * open;
    upper.rotation.z = 0.06 * (1 - brake) + 0.31 * open;
    lower.rotation.z = -0.09 * (1 - brake) - 0.56 * open;
  };
}
