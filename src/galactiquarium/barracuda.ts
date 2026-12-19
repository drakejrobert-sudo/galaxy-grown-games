import {
  DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Shape, ShapeGeometry, SphereGeometry,
} from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { barracuda, tank } from './definitions';
import type { Fish } from './rules';

// Share the surfaces across the school. Only the transforms and eye state vary.
export function barracudaSchool(view: SpaceViewport) {
  const ball = view.own(new SphereGeometry(1, 16, 12));
  const skin = view.own(new MeshStandardMaterial({ color: 0x23549b, metalness: 0.28, roughness: 0.34 }));
  const pearl = view.own(new MeshStandardMaterial({ color: 0xb0ffef }));
  const ink = view.own(new MeshBasicMaterial({ color: 0x0a1035 }));
  const glow = view.own(new MeshBasicMaterial({ color: 0x50ffda }));
  const hot = view.own(new MeshBasicMaterial({ color: 0xff2028 }));
  const halo = view.own(new MeshBasicMaterial({
    color: 0xff1927, transparent: true, opacity: 0.32, depthWrite: false,
  }));
  const trim = view.own(new MeshStandardMaterial({ color: 0x48d6cf, side: DoubleSide }));
  function blade(points: number[][]) {
    const shape = new Shape();
    points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
    return view.own(new ShapeGeometry(shape));
  }
  const fork = blade([[4, 0], [-21, 21], [-15, 4], [-10, 0], [-15, -4], [-21, -21]]);
  const crest = blade([[0, 8], [-25, 24], [-21, 12], [-32, 6]]);
  const wing = blade([[0, 0], [-20, -11], [-13, 0]]);
  return () => {
    const root = new Group(), tail = new Group(), jaw = new Group();
    root.add(tail, jaw, new Mesh(crest, trim));
    tail.position.x = -39;
    tail.add(new Mesh(fork, trim));
    jaw.position.set(20, -5, 0);
    function oval(parent: Group, material: MeshBasicMaterial | MeshStandardMaterial,
      x: number, y: number, z: number, w: number, h: number, d: number) {
      const m = new Mesh(ball, material);
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      parent.add(m);
      return m;
    }
    oval(root, skin, -1, 1, 0, 44, 13, 11);
    oval(root, pearl, -1, -5, 0, 35, 8, 10);
    oval(root, skin, 30, 2, 0, 19, 6, 8);
    oval(jaw, ink, 14, 1, 0, 15, 2, 7);
    oval(jaw, pearl, 14, -1, 0, 16, 2, 7);
    const flares: Mesh[] = [];
    const eyes = [-1, 1].map(side => {
      const fin = new Mesh(wing, trim);
      fin.position.set(10, -1, side * 11);
      root.add(fin);
      for (let i = 0; i < 5; i++) {
        oval(root, glow, 9 - i * 9, 5, side * (10 - i * 0.55), 1.6, 3.7, 1).rotation.z = -0.48;
      }
      oval(root, ink, 26, 5, 8 * side, 7, 6, 3);
      oval(root, ink, 28, 5, 11 * side, 1.5, 3, 1);
      flares.push(oval(root, halo, 26, 5, 10 * side, 10, 8, 2));
      return oval(root, glow, 26, 5, 10 * side, 5, 4, 1);
    });
    view.scene.add(root);
    return { root, pose(f: Fish, death = -1) {
      const dead = death >= 0, hungry = f.hunger >= barracuda.hungry;
      const hunt = dead ? undefined : f.hunt;
      const turn = hunt ? Math.min(1, hunt.elapsed / (barracuda.windup / 2)) : 0;
      const left = hunt && Math.cos(hunt.heading) < 0;
      const pitch = hunt ? Math.atan2(-Math.sin(hunt.heading), Math.abs(Math.cos(hunt.heading))) : 0;
      const yaw = f.yaw + ((left ? -Math.PI : 0) - f.yaw) * turn;
      // Two broad strokes travel from the rear body into the fork, then tuck
      // the tail behind the head for the straight portion of the strike.
      const launch = hunt ? hunt.elapsed - barracuda.windup : 0;
      const cycle = Math.max(0, Math.min(1, 1 + launch / barracuda.tailBeats));
      const beat = cycle * 4 * Math.PI;
      const loading = hunt && launch < 0;
      const glide = hunt && launch >= 0 && launch < barracuda.burst;
      const sweep = loading ? Math.sin(beat) : 0;
      const flex = loading ? Math.sin(beat + 0.65) * Math.sin(Math.PI * cycle) : 0;
      root.position.set(f.x, tank.height - f.y + Math.max(0, death) * 45, 20 + f.id % 12);
      root.rotation.set(dead ? Math.PI * Math.min(1, death * 4) : 0,
        yaw, pitch * turn - Math.atan2(f.vy, 180) * (1 - turn) + flex * 0.09, 'ZYX');
      root.scale.setScalar(Math.min(1, (1 - death) * 5));
      tail.rotation.y = loading ? sweep * 0.95 : Math.sin(f.phase) * (glide ? 0.14 : 0.78);
      tail.rotation.z = loading ? sweep * 0.64 : Math.cos(f.phase) * (glide ? 0.04 : 0.16);
      tail.position.y = -flex * 4;
      jaw.rotation.z = hunt ? -0.38 * cycle : 0;
      for (const light of flares) light.visible = !dead && hungry;
      for (const eye of eyes) {
        eye.material = dead ? ink : hungry ? hot : glow;
        eye.scale.set(hungry ? 7 : 5, hungry ? 5.6 : 4, 1);
      }
    } };
  };
}
