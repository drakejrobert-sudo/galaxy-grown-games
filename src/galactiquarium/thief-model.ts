import {
  Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Shape, ShapeGeometry, SphereGeometry,
} from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { tank } from './definitions';
import type { Aquarium } from './rules';

export function thiefModel(view: SpaceViewport) {
  const root = new Group();
  const sphere = view.own(new SphereGeometry(1, 24, 16));
  const ink = view.own(new MeshBasicMaterial({ color: 0x261633 }));
  const gold = view.own(new MeshBasicMaterial({ color: 0xffdc72 }));
  const white = view.own(new MeshBasicMaterial({ color: 0xfff8ec }));
  const mint = view.own(new MeshBasicMaterial({ color: 0x86ffdf }));
  const copper = view.own(new MeshStandardMaterial({ color: 0xf27537 }));
  const glass = view.own(new MeshStandardMaterial({
    color: 0x9aebee, transparent: true, opacity: 0.46, depthWrite: false,
  }));
  const silk = view.own(new MeshStandardMaterial({
    color: 0xfa6338, transparent: true, opacity: 0.89, side: DoubleSide,
  }));
  function oval(material: MeshBasicMaterial | MeshStandardMaterial, x: number, y: number,
    z: number, w: number, h: number, d: number) {
    const mesh = new Mesh(sphere, material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    root.add(mesh);
    return mesh;
  }
  function fin(shape: Shape, x: number, y: number, z: number) {
    const mesh = new Mesh(view.own(new ShapeGeometry(shape)), silk);
    mesh.position.set(x,y,z);
    root.add(mesh);
    return mesh;
  }
  // Taper toward the tail. Color the flanks in staggered rows of scales.
  const body = view.own(new SphereGeometry(1, 96, 56));
  const points = body.attributes.position;
  const colors = [];
  const tint = new Color();
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
    const girth = 0.9 + x*0.34;
    const py = y*girth*25;
    points.setXYZ(i, x*40, py, z*girth*16);
    const row = Math.floor(py/5);
    const scale = Math.cos(x*40 + row*Math.PI) + Math.sin(py*1.26);
    tint.set(py > 15 ? 0xb23730 : py < -10 ? 0xffcf86 : 0xff8235);
    if (x < 0.26) tint.multiplyScalar(0.92 + scale*0.14);
    if (Math.abs(py-6-x*4) < 1.6 && x < 0.32) tint.set(0xffdf78);
    colors.push(tint.r,tint.g,tint.b);
  }
  body.setAttribute('color', new Float32BufferAttribute(colors, 3));
  body.computeVertexNormals();
  const skin = view.own(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  root.add(new Mesh(body, skin));
  fin(new Shape().moveTo(0,0).quadraticCurveTo(-9,17,-42,20)
    .quadraticCurveTo(-35,11,-50,-9).lineTo(0,0), 18,14,-2);
  const tail = fin(new Shape().moveTo(0,5).quadraticCurveTo(-10,9,-24,23)
    .quadraticCurveTo(-23,9,-15,0).quadraticCurveTo(-23,-9,-24,-23)
    .quadraticCurveTo(-10,-9,0,-5).lineTo(0,5),-34,0,0);
  const wing = fin(new Shape().moveTo(0,0).quadraticCurveTo(-13,7,-27,1)
    .quadraticCurveTo(-22,-14,0,-6).lineTo(0,0), 6,1,18);
  oval(copper,37,-3,1,6,4,6);
  oval(ink,39,-3,6,5,0.9,1);
  oval(ink,24,6,13,18,10,5).rotation.z = -0.28;
  oval(gold,24,6,18,8,8,3);
  oval(ink,26,6,21,5.7,6,2);
  oval(white,27,9,23,2,2,1);
  oval(glass,1,-17,10,14,11,9);
  const cargo = oval(mint,1,-17,13,11,9,5);
  view.scene.add(root);
  return (s: Aquarium) => {
    const e = s.enemy;
    root.visible = e?.kind === 'thief';
    if (e?.kind !== 'thief') return;
    root.position.set(e.x, tank.height - e.y, 100);
    const direction = Math.cos(e.heading) < 0 ? -1 : 1;
    root.scale.x = direction;
    root.rotation.z = -Math.atan2(Math.sin(e.heading), Math.abs(Math.cos(e.heading))) * direction;
    const stroke = Math.sin(s.time * (e.haul ? 18 : 12));
    tail.rotation.y = stroke*0.82;
    tail.rotation.z = stroke*0.21;
    wing.rotation.z = 0.35 + stroke*0.31;
    cargo.visible = e.haul > 0;
    skin.emissive.setHex(s.time - e.hitAt < 0.1 ? 0xffdfaf : 0);
  };
}
