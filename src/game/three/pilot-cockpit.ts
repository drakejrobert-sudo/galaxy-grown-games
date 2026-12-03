import {
  BoxGeometry, BufferAttribute, BufferGeometry, Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry,
} from 'three';
import type { SpaceViewport } from './viewport';

// Built in camera space so the instruments and canopy stay fixed as the ship strafes.
export function createPilotCockpit(viewport: SpaceViewport) {
  const cockpit = new Group();
  const metal = viewport.own(new MeshBasicMaterial({ color: 0x132541 }));
  const inset = viewport.own(new MeshBasicMaterial({ color: 0x081322 }));
  const bevel = viewport.own(new MeshBasicMaterial({ color: 0x304e70 }));
  const teal = viewport.own(new MeshBasicMaterial({ color: 0x61efd8 }));
  const amber = viewport.own(new MeshBasicMaterial({ color: 0xffb367 }));
  const offline = viewport.own(new MeshBasicMaterial({ color: 0x293143 }));
  const tile = viewport.own(new BoxGeometry(1, 1, 1));

  function panel(points: number[][], material: MeshBasicMaterial, depth: number) {
    const shape = new Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) shape.lineTo(x, y);
    const mesh = new Mesh(viewport.own(new ShapeGeometry(shape)), material);
    mesh.position.z = depth;
    cockpit.add(mesh);
  }
  function bar(x: number, y: number, w: number, h: number, material: MeshBasicMaterial) {
    const mesh = new Mesh(tile, material);
    mesh.position.set(x, y, -97);
    mesh.scale.set(w, h, 0.25);
    cockpit.add(mesh);
    return mesh;
  }
  for (const side of [-1, 1]) {
    const mirror = (points: number[][]) => points.map(([x, y]) => [x * side, y]);
    panel(mirror([[92, 105], [79, 105], [66, 86], [88, 43], [94, 30], [100, 31]]), metal, -100);
    panel(mirror([[79, 105], [76, 105], [63, 86], [86, 42], [89, 43], [66, 86]]), bevel, -99);
    panel(mirror([[101, -110], [101, -44], [80, -51], [66, -65], [53, -73],
      [33, -76], [18, -83], [8, -110]]), metal, -100);
    panel(mirror([[101, -58], [80, -62], [69, -78], [49, -86], [31, -91],
      [27, -110], [101, -110]]), inset, -99);
    panel(mirror([[99, -45], [80, -50], [66, -64], [53, -72], [33, -75], [33, -77],
      [54, -74], [68, -67], [81, -53], [99, -48]]), bevel, -98);
    bar(side * 72, -72, 14, 1.4, teal);
    bar(side * 63, -77, 9, 1, bevel);
    for (let i = 0; i < 3; i++) bar(side * (74 + i * 4), -83, 2, 2, i === 2 ? amber : bevel);
  }
  panel([[-30, -110], [-27, -93], [-15, -85], [15, -85], [27, -93], [30, -110]], metal, -100);
  panel([[-21, -110], [-18, -97], [-10, -91], [10, -91], [18, -97], [21, -110]], inset, -99);
  panel([[-94, 104], [-63, 107], [-21, 107], [-12, 102], [12, 102], [21, 107],
    [63, 107], [94, 104], [94, 113], [-94, 113]], metal, -100);
  const hull = [-8, 0, 8].map(x => bar(x, -97, 5, 2, teal));
  const reticle = new Mesh(viewport.own(makeReticle()), teal);
  reticle.position.z = -100;
  cockpit.add(reticle);
  return {
    cockpit,
    update(integrity: number) {
      hull.forEach((lamp, index) => { lamp.material = index < integrity ? integrity === 1 ? amber : teal : offline; });
    },
  };
}

function makeReticle() {
  const vertices = [];
  for (const [x, y, a, b] of [[-5, 0, -2, 0], [2, 0, 5, 0], [0, -5, 0, -2], [0, 2, 0, 5]]) {
    vertices.push(x - .2, y - .2, 0, a + .2, y - .2, 0, a + .2, b + .2, 0,
      x - .2, y - .2, 0, a + .2, b + .2, 0, x - .2, b + .2, 0);
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
}
