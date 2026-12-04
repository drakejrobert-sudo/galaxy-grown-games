import {
  BoxGeometry, BufferGeometry, DoubleSide, Group, HemisphereLight, DirectionalLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, RingGeometry, Vector3,
} from 'three';
import {
  BOARDING_AIRLOCK_TARGETS, BOARDING_DEPTHS, BOARDING_EJECTION_TIME, BOARDING_INTERIOR_SLOTS,
  BOARDING_VENT_WARNING, HEIGHT, WIDTH, boardingAirlockTargetActive, boardingBoarderPose, boardingCover,
  type BoardingState,
} from '../rules';
import type { SpaceViewport } from './viewport';

const FLOOR_HORIZON = 70;
const FLOOR_DEPTH_PRODUCT = 2450;
const cargoDistance = (y: number, scale: number) => FLOOR_DEPTH_PRODUCT / (y + 69.5 * scale - FLOOR_HORIZON);
const FOV = 55;
const SCREEN_UNIT = 2 * Math.tan(FOV * Math.PI / 360) / HEIGHT;
type Point = readonly [x: number, y: number, depth: number];

/** Keep the 3D cues centered on the simulation's logical pixels at every viewport size. */
function screenPoint(x: number, y: number, depth: number) {
  return new Vector3((x - WIDTH / 2) * depth * SCREEN_UNIT, (HEIGHT / 2 - y) * depth * SCREEN_UNIT, -depth);
}

export function createLifeCorridor(viewport: SpaceViewport) {
  const { scene } = viewport;
  const camera = new PerspectiveCamera(FOV, WIDTH / HEIGHT, .15, 50);
  const box = viewport.own(new BoxGeometry());
  const ring = viewport.own(new RingGeometry(.85, 1, 32));
  const metal = (color: number) => viewport.own(new MeshStandardMaterial({ color, roughness: .86 }));
  const flat = (color: number) => viewport.own(new MeshBasicMaterial({ color }));
  const floor = metal(0x263c45), wall = metal(0x213441), panel = metal(0x3b5160), frame = metal(0x738793);
  const cargo = metal(0x9a623d), strap = metal(0x463637);
  const armor = metal(0x775362), joints = metal(0x312634);
  const amber = flat(0xffc977), bright = flat(0xb2fff0), idle = flat(0x53656d);
  const mint = flat(0x74e6db), red = flat(0xff6675), black = flat(0x091018), white = flat(0xf4fffc);
  const shade = viewport.own(new MeshStandardMaterial({ color: 0x455863, side: DoubleSide }));
  scene.add(new HemisphereLight(0xd7f2ff, 0x6a4b40, 2.25));
  const light = new DirectionalLight(0xb5dfeb, 1.8);
  light.position.set(-3, 5, 4);
  scene.add(light);

  function part(parent: Group | typeof scene, material: MeshStandardMaterial | MeshBasicMaterial,
    x: number, y: number, z: number, width: number, height: number, length: number) {
    const mesh = new Mesh(box, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, length);
    parent.add(mesh);
    return mesh;
  }

  function place(parent: Group | typeof scene, material: MeshStandardMaterial | MeshBasicMaterial,
    x: number, y: number, depth: number, width: number, height: number, length: number) {
    const p = screenPoint(x, y, depth);
    const unit = depth * SCREEN_UNIT;
    return part(parent, material, p.x, p.y, p.z, width * unit, height * unit, length);
  }

  function surface(material: MeshStandardMaterial, a: Point, b: Point, c: Point, d: Point) {
    const geometry = viewport.own(new BufferGeometry().setFromPoints([a, b, c, d].map(p => screenPoint(...p))));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.computeVertexNormals();
    material.side = DoubleSide;
    scene.add(new Mesh(geometry, material));
  }

  // The cargo feet and deck share a plane. The deck's projection converges above the reticle.
  const farFloor = FLOOR_HORIZON + FLOOR_DEPTH_PRODUCT / 18;
  const nearFloor = FLOOR_HORIZON + FLOOR_DEPTH_PRODUCT / 4;
  surface(floor, [-97, nearFloor, 4], [577, nearFloor, 4], [339, farFloor, 18], [141, farFloor, 18]);
  surface(shade, [-97, -40, 4], [141, 104, 18], [339, 104, 18], [577, -40, 4]);
  surface(wall, [-97, -40, 4], [141, 104, 18], [141, farFloor, 18], [-97, nearFloor, 4]);
  surface(wall, [577, -40, 4], [339, 104, 18], [339, farFloor, 18], [577, nearFloor, 4]);
  place(scene, panel, 240, 155, 17.9, 200, 104, .17);
  place(scene, black, 240, 164, 17.7, 69, 85, .15);
  place(scene, frame, 240, 119, 17.5, 75, 7, .16);
  for (const side of [-1, 1]) {
    surface(shade, [240 + side * 163, nearFloor - 2, 4], [240 + side * 148, nearFloor - 2, 4],
      [240 + side * 33, farFloor - .45, 18], [240 + side * 36, farFloor - .45, 18]);
  }
  for (const x of [216, 240, 264]) place(scene, mint, x, 135, 17.45, 12, 2, .08);

  for (const [depth, design] of BOARDING_DEPTHS.entries()) {
    for (const slot of BOARDING_INTERIOR_SLOTS) {
      const { x, y } = boardingCover(slot, depth);
      const s = design.scale;
      // Dimensions are measured on the near face so the covered head can clear the top.
      const front = cargoDistance(y, s);
      const base = screenPoint(x, y + 40 * s, front);
      const unit = front * SCREEN_UNIT * s;
      part(scene, cargo, base.x, base.y - 5 * unit, -front - .28, 77 * unit, 49 * unit, .56);
      part(scene, cargo, base.x, base.y + 27 * unit, -front - .32, 54 * unit, 16 * unit, .56);
      for (const side of [-1, 1]) {
        part(scene, strap, base.x + side * 20 * unit, base.y + 6 * unit, -front + .014, 4 * unit, 70 * unit, .04);
      }
      part(scene, idle, base.x, base.y - 11 * unit, -front + .016, 19 * unit, 5 * unit, .04);
    }
  }

  const locks = BOARDING_AIRLOCK_TARGETS.map((target, side) => {
    const doorX = side === 0 ? 48 : 432;
    const depth = 4.25;
    const recess = place(scene, black, doorX, 280, depth, 84, 174, .18);
    const left = place(scene, panel, doorX - 17, 280, depth - .15, 34, 154, .1);
    const right = place(scene, panel, doorX + 17, 280, depth - .15, 34, 154, .1);
    for (const edge of [-1, 1]) {
      place(scene, frame, doorX + edge * 42, 280, depth - .23, 16, 182, .15);
      place(scene, frame, doorX, 280 + edge * 85, depth - .23, 93, 12, .15);
    }
    const switchDepth = depth - .4;
    place(scene, black, target.x, target.y, switchDepth, 46, 47, .095);
    const switchPoint = screenPoint(target.x, target.y, switchDepth - .07);
    const lens = new Mesh(ring, idle);
    lens.position.copy(switchPoint);
    lens.scale.setScalar(target.radius * (switchDepth - .07) * SCREEN_UNIT);
    scene.add(lens);
    const center = place(scene, idle, target.x, target.y, switchDepth - .09, 12, 12, .025);
    const shift = 15 * (depth - .15) * SCREEN_UNIT;
    return {
      paint(state: BoardingState) {
        const lock = state.airlocks[side];
        const active = boardingAirlockTargetActive(state, side);
        const opening = lock.warning !== null ? (1 - lock.warning / BOARDING_VENT_WARNING) ** 2
          : Math.min(1, lock.openRemaining / .12);
        left.position.x = recess.position.x - shift * (1 + opening);
        right.position.x = recess.position.x + shift * (1 + opening);
        lens.material = center.material = active ? bright : lock.warning !== null ? amber : idle;
      },
    };
  });

  const figure = new Group();
  scene.add(figure);
  part(figure, armor, 0, 0, 0, 28, 34, 14);
  part(figure, armor, 0, 24, 0, 21, 18, 18);
  part(figure, amber, 0, 25, 9.4, 15, 3.6, 1);
  for (const side of [-1, 1]) {
    part(figure, joints, side * 10, -34, 0, 11, 34, 13);
    part(figure, armor, side * 18, 0, 0, 9, 28, 13);
  }
  const rifle = part(figure, black, 13, 8, 10, 24, 7, 11);
  const aimRing = new Mesh(ring, amber);
  scene.add(aimRing);

  const reticle = new Group();
  scene.add(reticle);
  for (const sign of [-1, 1]) {
    part(reticle, mint, sign * 10, 0, 0, 7, 2.2, .2);
    part(reticle, mint, 0, sign * 10, 0, 2.2, 7, .2);
  }
  const beam = part(scene, mint, 0, 0, 0, 1, 1, 1);
  const bolt = part(scene, red, 0, 0, 0, 1, 1, 1);
  const hit = part(scene, white, 0, 0, 0, 1, 1, 1);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const up = new Vector3(0, 1, 0);

  function trace(mesh: Mesh, from: Vector3, to: Vector3, width: number) {
    const direction = to.clone().sub(from);
    mesh.position.copy(from).addScaledVector(direction, .5);
    mesh.scale.set(width, direction.length(), width);
    if (direction.lengthSq() > 0) mesh.quaternion.setFromUnitVectors(up, direction.normalize());
  }

  return {
    paint(state: BoardingState, milliseconds: number) {
      for (const lock of locks) lock.paint(state);
      const boarder = state.boarders[0];
      const ejection = state.ejections[0];
      figure.visible = Boolean(boarder || ejection);
      aimRing.visible = boarder?.phase === 'exposed';
      if (boarder) {
        const pose = boardingBoarderPose(boarder);
        const base = cargoDistance(boarder.y, pose.scale) + .36;
        const covered = boarder.phase === 'warning';
        const depth = base + (covered ? .42 : boarder.phase === 'exposed' ? -.9 : 0);
        figure.position.copy(screenPoint(boarder.x, boarder.y + (covered ? 23 * pose.scale : 0), depth));
        figure.scale.setScalar(depth * SCREEN_UNIT * pose.scale);
        figure.rotation.z = 0;
        rifle.visible = !covered;
        rifle.rotation.z = boarder.phase === 'exposed' ? 0 : -.75;
        aimRing.position.copy(screenPoint(boarder.x, boarder.y, depth - .65));
        aimRing.scale.setScalar(BOARDING_DEPTHS[boarder.depth].radius * (depth - .65) * SCREEN_UNIT);
      } else if (ejection) {
        const t = 1 - ejection.remaining / BOARDING_EJECTION_TIME;
        const depth = 6 + t * 3;
        figure.position.copy(screenPoint(ejection.x + ((ejection.side ? 432 : 48) - ejection.x) * t,
          ejection.y + (280 - ejection.y) * t, depth));
        figure.scale.setScalar(depth * SCREEN_UNIT * ejection.scale * (1 - .85 * t));
        figure.rotation.z = reducedMotion.matches ? 0 : (ejection.side ? -1 : 1) * t;
      }

      reticle.position.copy(screenPoint(state.crosshairX, state.crosshairY, .5));
      reticle.scale.setScalar(.5 * SCREEN_UNIT);
      beam.visible = state.beamTime > 0;
      if (beam.visible) trace(beam, screenPoint(285, 510, .7), screenPoint(state.beamX, state.beamY, 4), .013);
      const laser = state.lasers[0];
      bolt.visible = Boolean(laser);
      if (laser) {
        const start = screenPoint(laser.x, laser.y, 8);
        const end = screenPoint(240, 540, .8);
        const progress = 1 - laser.remaining / laser.duration;
        trace(bolt, start.clone().lerp(end, Math.max(0, progress - .14)), start.lerp(end, progress), .045);
      }
      hit.visible = state.hitFlash > 0 || state.impactFlash > 0;
      if (hit.visible) {
        const impact = state.impactFlash > 0 && state.hitFlash <= 0;
        hit.position.copy(impact ? screenPoint(state.impactSide ? 449 : 31, 280, .55) : screenPoint(state.hitX, state.hitY, .55));
        hit.material = impact ? red : white;
        hit.scale.set(.018, impact ? .23 : .018, .005);
      }
      viewport.render(camera, milliseconds);
    },
  };
}
