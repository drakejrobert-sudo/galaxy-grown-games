import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, Group, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial,
  Shape, ShapeGeometry, TorusGeometry, Vector3,
} from 'three';
import { HEIGHT, WIDTH, pilotCourseRandom, type SpaceBattlePilotState } from '../rules';
import { offscreenShotWarning, type WarningEdge } from './space-shot-warning';
import type { SpaceViewport } from './viewport';

const EYE_HEIGHT = 31;
const EYE_SETBACK = 58;

// The simulation still flies in one plane. Its down-screen Y becomes depth toward the cockpit.
export function createSpaceBattlePilotView({ scene, own, render }: SpaceViewport) {
  scene.background = new Color(0x080f23);
  const camera = new PerspectiveCamera(62, WIDTH / HEIGHT, 2, 2200);
  camera.rotation.x = -0.13;
  scene.add(camera);
  const cockpit = new Group();
  camera.add(cockpit);
  cockpit.position.z = -40;
  const halfHeight = Math.tan(camera.fov * Math.PI / 360) * 40;
  const halfWidth = halfHeight * camera.aspect;

  const box = own(new BoxGeometry(1, 1, 1));
  const crystalShape = own(new IcosahedronGeometry(1, 0));
  const rimShape = own(new TorusGeometry(0.85, 0.075, 5, 20));
  const boltShape = own(new ConeGeometry(1, 1, 5));
  const panel = own(new PlaneGeometry(1, 1));
  const armor = own(new MeshBasicMaterial({ color: 0xab709d }));
  const alloy = own(new MeshBasicMaterial({ color: 0xca94ad }));
  const flare = own(new MeshBasicMaterial({ color: 0xffa479 }));
  const bolt = own(new MeshBasicMaterial({ color: 0xff5577 }));
  const mint = own(new MeshBasicMaterial({ color: 0x73ffe3 }));
  const canister = own(new MeshBasicMaterial({ color: 0x248686 }));
  const frame = own(new MeshBasicMaterial({ color: 0x1b2c4d, depthTest: false, depthWrite: false }));
  const trim = own(new MeshBasicMaterial({ color: 0x54749e, depthTest: false, depthWrite: false }));
  const instrument = own(new MeshBasicMaterial({ color: 0x68cbbd, depthTest: false, depthWrite: false }));
  const cue = own(new MeshBasicMaterial({ color: 0xff9a63, depthTest: false, depthWrite: false }));
  const damage = own(new MeshBasicMaterial({
    color: 0xff5673, transparent: true, opacity: 0.12, depthTest: false, depthWrite: false,
  }));

  function strip(x: number, y: number, width: number, height: number, material: MeshBasicMaterial) {
    const mesh = new Mesh(panel, material);
    mesh.position.set(x * halfWidth, y * halfHeight, 0);
    mesh.scale.set(width * halfWidth, height * halfHeight, 1);
    mesh.renderOrder = 1;
    cockpit.add(mesh);
    return mesh;
  }
  function canopyPanel(points: readonly (readonly [number, number])[], side: number, material: MeshBasicMaterial) {
    const toPoint = ([x, y]: readonly [number, number]) => new Vector3(x * side * halfWidth, y * halfHeight, 0);
    const [first, ...rest] = points.map(toPoint);
    const outline = new Shape();
    outline.moveTo(first.x, first.y);
    for (const point of rest) outline.lineTo(point.x, point.y);
    outline.closePath();
    const mesh = new Mesh(own(new ShapeGeometry(outline)), material);
    mesh.renderOrder = 1;
    cockpit.add(mesh);
  }
  for (const side of [-1, 1]) {
    strip(side * 0.986, 0, 0.032, 2, frame);
    strip(side * 0.968, 0, 0.01, 2, trim);
    strip(0, side * 0.986, 2, 0.035, frame);
    canopyPanel([[1, 1], [0.73, 1], [1, 0.79]], side, frame);
    canopyPanel([[1, 0.79], [0.73, 1], [0.765, 1], [1, 0.81]], side, trim);
    canopyPanel([[1, -1], [0.39, -1], [0.65, -0.9], [1, -0.76]], side, frame);
    canopyPanel([[1, -0.76], [0.65, -0.9], [0.4, -1], [0.46, -1], [1, -0.781]], side, trim);
    strip(side * 0.81, -0.932, 0.13, 0.014, instrument);
  }
  strip(0, -0.975, 0.67, 0.09, frame);
  strip(0, -0.928, 0.46, 0.012, trim);
  const impact = strip(0, 0, 2, 2, damage);
  impact.renderOrder = 3;

  const chevron = new Shape();
  chevron.moveTo(-1, -0.5);
  chevron.lineTo(0, 0.8);
  chevron.lineTo(1, -0.5);
  chevron.lineTo(0, -0.08);
  chevron.closePath();
  const cueShape = own(new ShapeGeometry(chevron));
  const cues = new Map<WarningEdge, Mesh>();
  const edges = [
    { edge: 'left', x: -0.89, y: 0, rotation: Math.PI / 2 },
    { edge: 'right', x: 0.89, y: 0, rotation: -Math.PI / 2 },
    { edge: 'top', x: 0, y: 0.87, rotation: 0 },
    { edge: 'bottom', x: 0, y: -0.86, rotation: Math.PI },
  ] as const;
  for (const { edge, x, y, rotation } of edges) {
    const arrow = new Mesh(cueShape, cue);
    arrow.position.set(x * halfWidth, y * halfHeight, 0);
    arrow.rotation.z = rotation;
    arrow.scale.setScalar(1.65);
    arrow.renderOrder = 2;
    cockpit.add(arrow);
    cues.set(edge, arrow);
  }

  const skyRandom = pilotCourseRandom(148);
  const stars = new Float32Array(420 * 3);
  for (let i = 0; i < stars.length; i += 3) {
    stars[i] = WIDTH / 2 + (skyRandom() - 0.5) * 2650;
    stars[i + 1] = (skyRandom() - 0.5) * 2000;
    stars[i + 2] = -skyRandom() * 1480;
  }
  const sky = own(new BufferGeometry()).setAttribute('position', new BufferAttribute(stars, 3));
  scene.add(new Points(sky, own(new PointsMaterial({ color: 0x9cb2da, size: 2.4 }))));

  const shipModels: Group[] = [];
  const fuelModels: Group[] = [];
  const shotModels: Mesh[] = [];
  function shipModel() {
    const ship = new Group();
    const body = new Mesh(crystalShape, armor);
    body.scale.set(0.58, 0.38, 1.22);
    const nose = new Mesh(crystalShape, alloy);
    nose.position.z = 0.62;
    nose.scale.set(0.34, 0.29, 0.65);
    ship.add(body, nose);
    for (const side of [-1, 1]) {
      const wing = new Mesh(box, alloy);
      wing.position.set(side * 0.65, 0, -0.12);
      wing.scale.set(0.84, 0.22, 0.66);
      wing.rotation.y = side * 0.4;
      const lamp = new Mesh(box, flare);
      lamp.position.set(side * 0.74, 0.06, 0.29);
      lamp.scale.set(0.19, 0.15, 0.12);
      ship.add(wing, lamp);
    }
    return ship;
  }
  function fuelModel() {
    const fuel = new Group();
    const body = new Mesh(crystalShape, canister);
    body.scale.set(0.67, 0.93, 0.67);
    const rim = new Mesh(rimShape, mint);
    rim.position.z = 0.42;
    const horizontal = new Mesh(box, mint);
    horizontal.scale.set(0.65, 0.19, 0.1);
    horizontal.position.z = 0.78;
    const vertical = new Mesh(box, mint);
    vertical.scale.set(0.19, 0.65, 0.1);
    vertical.position.z = 0.78;
    fuel.add(body, rim, horizontal, vertical);
    return fuel;
  }
  // Retain the peak number of models for this run. All meshes share geometry and materials.
  function paintModels<Model extends Object3D, Entity>(
    models: Model[], entities: readonly Entity[], makeModel: () => Model, place: (model: Model, entity: Entity) => void,
  ) {
    while (models.length < entities.length) {
      const model = makeModel();
      models.push(model);
      scene.add(model);
    }
    for (const [index, model] of models.entries()) {
      const entity = entities[index];
      model.visible = entity !== undefined;
      if (entity !== undefined) place(model, entity);
    }
  }

  const projected = new Vector3();
  const cameraSpace = new Vector3();
  return {
    paint(state: SpaceBattlePilotState, milliseconds: number) {
      camera.position.set(state.x, EYE_HEIGHT, state.y + EYE_SETBACK);
      camera.updateMatrixWorld();
      impact.visible = state.impactFlash > 0;
      for (const arrow of cues.values()) arrow.visible = false;
      paintModels(shipModels, state.enemies, shipModel, (model, ship) => {
        model.position.set(ship.x, 0, ship.y);
        model.scale.setScalar(ship.radius);
        model.rotation.y = Math.atan2(ship.vx, ship.speed);
      });
      paintModels(fuelModels, state.fuelCells, fuelModel, (model, cell) => {
        model.position.set(cell.x, 0, cell.y);
        model.scale.setScalar(cell.radius);
        model.rotation.y = Math.sin(state.elapsed * 2 + cell.id) * 0.33;
      });
      paintModels(shotModels, state.shots, () => new Mesh(boltShape, bolt), (model, shot) => {
        model.position.set(shot.x, 0, shot.y);
        model.rotation.set(Math.PI / 2, 0, -Math.atan2(shot.vx, shot.vy), 'YXZ');
        model.scale.set(shot.radius, shot.radius * 4, shot.radius);
        projected.copy(model.position).project(camera);
        cameraSpace.copy(model.position).applyMatrix4(camera.matrixWorldInverse);
        const edge = offscreenShotWarning(state, shot, {
          x: projected.x, y: projected.y, inFront: cameraSpace.z < -camera.near,
        });
        if (edge) cues.get(edge)!.visible = true;
      });
      render(camera, milliseconds);
    },
  };
}
