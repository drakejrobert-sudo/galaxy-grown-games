import { barracudaSchool } from './barracuda';
import {
  CanvasTexture, ConeGeometry, DirectionalLight, HemisphereLight, InstancedMesh,
  MeshStandardMaterial, MeshBasicMaterial, Object3D, OrthographicCamera, RingGeometry,
  SRGBColorSpace, SphereGeometry,
} from 'three';
import type { SpaceViewport } from '../game/three/viewport';
import { snapper } from './snapper';
import { farewell, tank, type AquariumId } from './definitions';
import { school } from './creatures';
import type { Aquarium } from './rules';
import { incubator } from './incubator';
import { reef } from './reef';
import { beacon, grotto } from './grotto';
import { thiefModel } from './thief-model';

export function scene(view: SpaceViewport, aquarium: AquariumId) {
  const camera = new OrthographicCamera(0, tank.width, tank.height, 0, 1, 1000);
  camera.position.z = 500;
  const isGrotto = aquarium === 'grotto';
  const background = isGrotto ? grotto() : reef();
  const build = isGrotto ? beacon : incubator;
  const texture = view.own(new CanvasTexture(background));
  let installed = 0;
  texture.colorSpace = SRGBColorSpace;
  view.scene.background = texture;
  const sun = new DirectionalLight(0xfff7e5, 2.1);
  sun.position.set(1, 3, 3);
  view.scene.add(sun, new HemisphereLight(0xfffaff, 0xf4baff, 1.9));
  const spawn = { guppy: school(view, 'guppy'), idol: school(view, 'idol'), barracuda: barracudaSchool(view) };
  const predator = snapper(view);
  const pickpocket = isGrotto ? thiefModel(view) : undefined;
  const pools: Record<keyof typeof spawn, ReturnType<typeof spawn.guppy>[]> = { guppy: [], idol: [], barracuda: [] };
  const obj = new Object3D();
  function batch(geometry: ConeGeometry | RingGeometry | SphereGeometry,
    material: MeshStandardMaterial | MeshBasicMaterial, count: number) {
    const mesh = view.own(new InstancedMesh(view.own(geometry), view.own(material), count));
    mesh.frustumCulled = false;
    view.scene.add(mesh);
    return mesh;
  }
  const crystals = batch(new ConeGeometry(1, 1, 5), new MeshStandardMaterial({
    color: isGrotto ? 0xa285ff : 0x57e4ff, emissive: isGrotto ? 0x34105e : 0x0c7068, flatShading: true,
  }), 18);
  const leaf = new SphereGeometry(1, 8, 14);
  const pos = leaf.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (1 - y * y) + Math.sin(y * 3) * 0.72);
  }
  leaf.computeVertexNormals();
  const leaves = batch(leaf, new MeshStandardMaterial({
    color: 0x1b938e, emissive: 0x10184d,
  }), 36);
  const bubbles = batch(new RingGeometry(0.83, 1, 16),
    new MeshBasicMaterial({ color: 0x9affff, transparent: true, opacity: 0.46 }), 48);
  for (let i = 0; i < crystals.count; i++) {
    const x = 18 + i * 53 % 176;
    const h = 30 + i * 47 % 88;
    obj.position.set(i % 2 ? x : tank.width - x, 20 + h / 2, -70);
    obj.rotation.set(0, i * 3, Math.sin(i * 32) * 0.45);
    obj.scale.set(h * 0.18, h, 15);
    obj.updateMatrix();
    crystals.setMatrixAt(i, obj.matrix);
  }
  return (s: Aquarium, ms: number) => {
    // Parts are permanent within a run. Rebuild layers in order after context loss.
    while (installed < s.parts) {
      build(background.getContext('2d')!, ++installed);
      texture.needsUpdate = true;
    }
    const t = s.time;
    predator(s);
    pickpocket?.(s);
    const used = { guppy: 0, idol: 0, barracuda: 0 };
    function pose(f: Aquarium['fish'][number], death?: number) {
      const kind = f.species;
      const index = used[kind]++;
      const model = pools[kind][index] ?? (pools[kind][index] = spawn[kind]());
      model.root.visible = true;
      model.pose(f, death);
    }
    for (const f of s.fish) pose(f);
    for (const { fish, until } of s.farewells) pose(fish, Math.max(0, 1 - (until - t) / farewell));
    for (const kind of ['guppy', 'idol', 'barracuda'] as const)
      for (let i = used[kind]; i < pools[kind].length; i++) pools[kind][i].root.visible = false;
    for (let i = 0; i < leaves.count; i++) {
      const h = 12 + i * 71 % 37, x = 16 + i * 43 % 243;
      obj.position.set(i % 2 ? x : tank.width - x, h, -40);
      obj.rotation.set(0, 0, Math.sin(i) * 0.8 + 0.13 * Math.sin(t * 1.5 + i));
      obj.scale.set(9, h, 5);
      obj.updateMatrix();
      leaves.setMatrixAt(i, obj.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < bubbles.count; i++) {
      const y = (t * (18 + i % 14) + i * 117) % tank.height;
      obj.position.set(20 + i * 199 % 756 + 9 * Math.sin(i + y / 40), y, -125);
      obj.rotation.set(0, 0, 0);
      obj.scale.setScalar(1.5 + i % 6);
      obj.updateMatrix();
      bubbles.setMatrixAt(i, obj.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    view.render(camera, ms);
  };
}
