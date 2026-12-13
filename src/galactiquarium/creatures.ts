import {
  Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Shape, ShapeGeometry, SphereGeometry, Float32BufferAttribute,
} from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { stage, type Fish } from './rules';
import { species, tank, type Species } from './definitions';

export function school(view: SpaceViewport, kind: Species) {
  const profile = species[kind];
  const idol = kind === 'idol';
  const trim = idol ? 0xb28aff : 0xff5488;
  const goldColor = idol ? 0xffdf77 : 0xffbd53;
  const ball = view.own(new SphereGeometry(1, 16, 12));
  const body = view.own(new SphereGeometry(1, 32, 20));
  const pos = body.attributes.position;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const taper = 1 + x * 0.34;
    pos.setXYZ(i, x * 41, y * 28 * taper, z * 21 * taper);
    const c = new Color('#ff9650').lerp(new Color('#ff3967'), Math.max(0, y + 0.2));
    if (y < -0.25) c.lerp(new Color('#fff7c9'), Math.min(1, -3 * (y + 0.25)));
    if (x < -0.1 && Math.sin(x * 22 + y * y * 3) > 0.2) c.lerp(new Color('#f34775'), 0.48);
    if (idol) {
      const band = x + 0.25 * y;
      const dark = Math.max(0,
        1 - Math.abs(band + 0.39) / 0.29,
        1 - Math.abs(band - 0.34) / 0.27);
      pos.setXYZ(i, x * (x > 0 ? 44 : 32), y * (37 - 18 * Math.max(0, x)), z * 13);
      c.set('#fff4dc').lerp(new Color('#24213e'), Math.min(1, dark * 1.8));
      if (y > 0.24) c.lerp(new Color('#b998ff'), y * 0.48);
      if (x > 0.66 || x < -0.77) c.lerp(new Color('#ffc85e'), 0.83);
    }
    colors.push(c.r, c.g, c.b);
  }
  body.setAttribute('color', new Float32BufferAttribute(colors, 3));
  body.computeVertexNormals();
  const skin = view.own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  const flat = (color: number) => view.own(new MeshBasicMaterial({ color, side: DoubleSide }));
  const white = flat(0xfffbea), ink = flat(0x20204b), blush = flat(0xf55267);
  const fin = view.own(new ShapeGeometry(new Shape().moveTo(0, 0)
    .bezierCurveTo(-12, 8, -26, 3, -32, -14)
    .bezierCurveTo(-11, -19, -7, -12, 0, 0)));
  const tail = view.own(new ShapeGeometry(new Shape().moveTo(4, 0)
    .bezierCurveTo(-10, 16, -22, 27, -41, 29)
    .quadraticCurveTo(-42, 13, -29, 1)
    .quadraticCurveTo(-41, -10, -39, -26)
    .bezierCurveTo(-20, -25, -12, -13, 4, 0)));
  const streamer = idol ? view.own(new ShapeGeometry(new Shape().moveTo(20, 0)
    .bezierCurveTo(10, 25, -13, 46, -57, 39)
    .bezierCurveTo(-30, 36, -23, 17, -8, -9)
    .quadraticCurveTo(6, -14, 20, 0))) : fin;
  const ribbon = idol ? view.own(new ShapeGeometry(new Shape().moveTo(16, 2)
    .bezierCurveTo(3, 24, -20, 40, -54, 39)
    .bezierCurveTo(-25, 34, -10, 19, -1, -2)
    .quadraticCurveTo(8, -4, 16, 2))) : fin;
  const aqua = flat(0x69fff3);
  return () => {
    const root = new Group();
    const pink = flat(trim), gold = flat(goldColor);
    // Only this model's vertex colors change. Geometry for eyes and fins stays shared.
    const local = view.own(body.clone());
    const tint = local.attributes.color;
    const sick = new Color('#82dc74'), pale = new Color('#e0e4e8'), mix = new Color();
    let previous = 0;
    root.add(new Mesh(local, skin));
    const eyes: Mesh[] = [], crosses: Mesh[] = [];
    const fan = new Mesh(tail, pink);
    fan.position.x = idol ? -25 : -33;
    const inner = new Mesh(tail, gold);
    inner.scale.setScalar(0.73);
    inner.position.z = 0.3;
    fan.add(inner);
    const crest = new Mesh(streamer, pink);
    crest.position.set(idol ? -5 : 14, idol ? 27 : 22, 0);
    crest.rotation.z = idol ? 0 : -0.85;
    if (idol) {
      const stripe = new Mesh(ribbon, gold);
      stripe.position.z = 0.4;
      crest.add(stripe);
      const keel = new Mesh(fin, pink);
      keel.position.set(7, -25, 0);
      keel.scale.set(0.9, 0.75, 1);
      root.add(keel);
    }
    root.add(fan, crest);
    function oval(mat: MeshBasicMaterial, x: number, y: number, z: number, w: number, h: number, d: number) {
      const mesh = new Mesh(ball, mat);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      root.add(mesh);
      return mesh;
    }
    const fins: Mesh[] = [], marks: Mesh[] = [];
    for (const side of [-1, 1]) {
      const eyeDepth = idol ? 10 : 16;
      oval(white, 21, 6, eyeDepth * side, idol ? 9 : 12, idol ? 10 : 13, 7);
      eyes.push(oval(ink, 24, 6, (eyeDepth + 5) * side, idol ? 6.5 : 8.4, idol ? 7.5 : 9.5, 4),
        oval(white, 26, 10, (eyeDepth + 9) * side, 3.4, 3.4, 1),
        oval(white, 21, 3, (eyeDepth + 9) * side, 1.5, 1.5, 1));
      for (const tilt of [-0.78, 0.78]) {
        const stroke = oval(ink, 21, 6, (eyeDepth + 8) * side, 2.6, 11, 2);
        stroke.rotation.z = tilt;
        crosses.push(stroke);
      }
      if (!idol) oval(blush, 17, -8, 20 * side, 5, 2.5, 1);
      const wing = new Mesh(fin, gold);
      wing.position.set(4, -4, (idol ? 14 : 22) * side);
      root.add(wing);
      fins.push(wing);
      for (const [x, y] of [[-5, 14], [-15, 7], [-24, 10]]) {
        marks.push(oval(aqua, x, y, (idol ? 12 : 21 + x * 0.25) * side, 3, 3, 2));
      }
    }
    oval(ink, idol ? 43 : 39, -4, 0, 2, 1.4, 7);
    view.scene.add(root);
    return { root, pose(f: Fish, death = -1) {
      const dead = death >= 0;
      const illness = dead ? 1 : f.hunger < profile.warning ? 0
        : 0.35 + 0.65 * (f.hunger - profile.warning) / (profile.starvation - profile.warning);
      const tone = Math.round((illness + Math.max(0, death)) * 30) / 30;
      if (tone !== previous) {
        for (let i = 0; i < tint.count; i++) {
          mix.fromArray(colors, i * 3).lerp(sick, Math.sqrt(Math.min(1, tone))).lerp(pale, Math.max(0, tone - 1));
          tint.setXYZ(i, mix.r, mix.g, mix.b);
        }
        pink.color.setHex(trim).lerp(sick, Math.min(1, tone)).lerp(pale, Math.max(0, tone - 1));
        gold.color.setHex(goldColor).lerp(sick, Math.min(1, tone)).lerp(pale, Math.max(0, tone - 1));
        tint.needsUpdate = true;
        previous = tone;
      }
      eyes.forEach(m => { m.visible = !dead; });
      crosses.forEach(m => { m.visible = dead; });
      const age = stage(f);
      const phase = f.phase;
      root.position.set(f.x, tank.height - f.y + Math.max(0, death) * 45, f.id % 12 * 0.6);
      root.rotation.y = dead ? (f.vx < 0 ? -Math.PI : 0) : f.yaw;
      root.rotation.x = dead ? Math.PI * Math.min(1, death * 4) : 0;
      root.rotation.z = -Math.atan2(f.vy, 180) + 0.035 * Math.sin(phase);
      root.scale.setScalar([0.59, 0.78, 1][age] * Math.min(1, (1 - death) * 5));
      fan.rotation.y = Math.sin(phase) * 0.62 * (1 - illness);
      fan.rotation.z = Math.cos(phase) * 0.13 * (1 - illness) + illness * 0.54;
      fan.scale.setScalar(0.72 + 0.14 * age);
      crest.visible = idol || age > 0;
      if (idol) {
        crest.rotation.z = 0.08 * Math.sin(phase * 0.65) * (1 - illness) + illness * 0.65;
        crest.scale.setScalar(0.72 + 0.14 * age);
      }
      marks.forEach((mark, i) => { mark.visible = age === 2 || (age === 1 && i % 3 === 0); });
      fins.forEach((wing, i) => {
        wing.rotation.y = (i ? 1 : -1) * (0.39 + 0.38 * Math.sin(phase));
        wing.rotation.z = 0.18 * Math.cos(phase) * (1 - illness) + illness * 1.1;
      });
    } };
  };
}
