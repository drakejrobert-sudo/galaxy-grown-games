import { ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, RingGeometry } from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { tank } from './definitions';
import type { Aquarium } from './rules';

export function thiefModel(view: SpaceViewport) {
  const root = new Group();
  const shell = view.own(new OctahedronGeometry(1));
  const fin = view.own(new ConeGeometry(1, 1, 4));
  const ring = view.own(new RingGeometry(0.68, 1, 6));
  const metal = view.own(new MeshBasicMaterial({ color: 0xfcaa57 }));
  const outline = view.own(new MeshBasicMaterial({ color: 0x44245b }));
  const glow = view.own(new MeshBasicMaterial({ color: 0xb1ffec, side: DoubleSide }));
  function piece(geometry: typeof shell | typeof fin | typeof ring, material: MeshBasicMaterial,
    x: number, y: number, depth: number, w: number, h: number) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, depth);
    mesh.scale.set(w, h, 14);
    root.add(mesh);
    return mesh;
  }
  piece(shell, outline, -3, 0, 0, 48, 40);
  piece(shell, metal, 0, 0, 8, 42, 35);
  piece(fin, metal, -32, 24, 2, 17, 21).rotation.z = -0.55;
  piece(fin, metal, -32, -24, 2, 17, 21).rotation.z = Math.PI + 0.55;
  piece(ring, outline, 21, 0, 23, 17, 21);
  piece(ring, glow, 25, 0, 24, 12, 14);
  const cargo = piece(shell, glow, -18, 0, 23, 8, 12);
  view.scene.add(root);
  return (s: Aquarium) => {
    const e = s.enemy;
    root.visible = e?.kind === 'thief';
    if (e?.kind !== 'thief') return;
    root.position.set(e.x, tank.height - e.y, 100);
    root.rotation.z = -e.heading;
    cargo.visible = e.haul > 0;
    metal.color.setHex(s.time - e.hitAt < 0.1 ? 0xffefd0 : 0xfcaa57);
  };
}
