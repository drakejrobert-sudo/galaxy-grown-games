import {
  AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, DirectionalLight,
  DoubleSide, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PerspectiveCamera, Points, PointsMaterial, TorusGeometry,
} from 'three';
import {
  BOARDING_PILOT_FORWARD_SPEED, boardingPilotAttackPosition, boardingPilotRandom, HEIGHT, PILOT_RADIUS, WIDTH,
  type BoardingPilotState,
} from '../rules';
import { createPilotCockpit } from './pilot-cockpit';
import type { SpaceViewport } from './viewport';

const CAMERA_SETBACK = 140;
const VISIBLE_DEPTH = 2100;
type Ring = BoardingPilotState['rings'][number];
type Debris = BoardingPilotState['debris'][number];

export function createPilotScene(viewport: SpaceViewport, initial: BoardingPilotState) {
  const { scene, own } = viewport;
  scene.background = new Color(0x060d1d);
  const camera = new PerspectiveCamera(2 * Math.atan(HEIGHT / 520) * 180 / Math.PI, WIDTH / HEIGHT, 2, 2700);
  scene.add(camera);
  const instruments = createPilotCockpit(viewport);
  camera.add(instruments.cockpit);

  const sun = new DirectionalLight(0xc2deff, 2.2);
  sun.position.set(-220, 360, -155);
  scene.add(new AmbientLight(0xa9b0ff, 1.15), sun);

  const gateShape = own(new TorusGeometry(1.035, .035, 5, 32));
  const brace = own(new BoxGeometry(1, 1, 1));
  const rock = own(new IcosahedronGeometry(1, 1));
  const nose = own(new ConeGeometry(0.42, 2.2, 5));
  const gate = own(new MeshBasicMaterial({ color: 0x80ffe4 }));
  const distant = own(new MeshBasicMaterial({ color: 0x3d9f9d }));
  const salvage = own(new MeshBasicMaterial({ color: 0xffcc7a }));
  const repair = own(new MeshBasicMaterial({ color: 0x91eaff }));
  const stone = own(new MeshLambertMaterial({ color: 0xa58a9f, flatShading: true }));
  const alloy = own(new MeshLambertMaterial({ color: 0x7f8fb5, flatShading: true }));
  const caution = own(new MeshBasicMaterial({ color: 0xffb56d }));
  const exhaust = own(new MeshBasicMaterial({ color: 0xff804b }));
  const threat = own(new MeshBasicMaterial({ color: 0xff4d5b, depthTest: false }));
  const attack = new Group();
  const projectile = new Mesh(nose, exhaust);
  projectile.rotation.x = Math.PI / 2;
  const warningHalo = new Mesh(gateShape, threat);
  warningHalo.scale.setScalar(20);
  const tail = new Mesh(nose, threat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.z = -12;
  attack.add(projectile, warningHalo, tail);
  scene.add(attack);

  const meshPart = (group: Group, material: MeshBasicMaterial | MeshLambertMaterial,
    x: number, y: number, w: number, h: number, depth: number, angle = 0) => {
    const part = new Mesh(brace, material);
    part.position.set(x, y, 0);
    part.scale.set(w, h, depth);
    part.rotation.z = angle;
    group.add(part);
  };
  const rings = new Map<Ring, { group: Group; rim: Mesh }>();
  for (const ring of initial.rings) {
    const group = new Group();
    const material = ring.kind === 'bonus' ? salvage : ring.kind === 'repair' ? repair : distant;
    const rim = new Mesh(gateShape, material);
    group.add(rim);
    if (ring.kind === 'required') {
      for (const side of [-1, 1]) {
        meshPart(group, gate, side * 1.06, 0, .14, .16, .12);
        meshPart(group, gate, 0, side * 1.06, .16, .14, .12);
      }
    } else if (ring.kind === 'bonus') {
      meshPart(group, material, 0, 1.06, .27, .27, .1, Math.PI / 4);
    } else {
      meshPart(group, material, 0, 1.07, .33, .08, .1);
      meshPart(group, material, 0, 1.07, .08, .33, .1);
    }
    group.position.set(ring.x - WIDTH / 2, HEIGHT / 2 - ring.y, 0);
    group.scale.setScalar(ring.radius);
    rings.set(ring, { group, rim });
    scene.add(group);
  }

  const visuals = boardingPilotRandom(174);
  const field = new Map<Debris, { group: Group; body: Group; outline: Mesh; spin: number; roll: number }>();
  for (const piece of initial.debris) {
    const group = new Group();
    const body = new Group();
    if (piece.kind === 'asteroid') {
      const mesh = new Mesh(rock, stone);
      mesh.scale.set(.95, .82 + visuals() * .16, .87);
      body.add(mesh);
    } else {
      meshPart(body, alloy, 0, 0, 1.52, .48, .46, .25);
      meshPart(body, alloy, -.36, .34, .75, .46, .24, piece.shape === 'panel' ? .15 : -.55);
      meshPart(body, alloy, .42, -.34, .25, .78, .24, piece.shape === 'antenna' ? .8 : -.32);
      meshPart(body, salvage, .38, .06, .21, .08, .48, .25);
    }
    group.position.set(piece.x - WIDTH / 2, HEIGHT / 2 - piece.y, 0);
    group.scale.setScalar(piece.radius);
    const spin = (visuals() - .5) * .8;
    const roll = visuals() * Math.PI * 2;
    body.rotation.set(roll / 2, roll / 3, roll);
    const outline = new Mesh(gateShape, caution);
    outline.scale.setScalar(1.16);
    group.add(body, outline);
    field.set(piece, { group, body, outline, spin, roll });
    scene.add(group);
  }

  const starCount = 460;
  const starPositions = new Float32Array(starCount * 3);
  const starOffsets = new Float32Array(starCount);
  const starColors = new Float32Array(starCount * 3);
  const color = new Color();
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (visuals() - .5) * 4200;
    starPositions[i * 3 + 1] = (visuals() - .5) * 4500;
    starOffsets[i] = visuals() * VISIBLE_DEPTH;
    color.set(i % 7 === 0 ? 0x96cbff : i % 11 === 0 ? 0xffdea1 : 0x8799bf).toArray(starColors, i * 3);
  }
  const starPosition = new BufferAttribute(starPositions, 3);
  const sky = own(new BufferGeometry()).setAttribute('position', starPosition)
    .setAttribute('color', new BufferAttribute(starColors, 3));
  const stars = new Points(sky, own(new PointsMaterial({ size: 4.6, vertexColors: true })));
  stars.frustumCulled = false;
  scene.add(stars);

  // A few short streaks suggest speed, with their motion tied to simulation time.
  const streakData = new Float32Array(12 * 6);
  const streakPosition = new BufferAttribute(streakData, 3);
  const streaks = new LineSegments(own(new BufferGeometry()).setAttribute('position', streakPosition),
    own(new LineBasicMaterial({ color: 0x466790, transparent: true, opacity: .52 })));
  streaks.frustumCulled = false;
  scene.add(streaks);
  const burstGeometry = own(new BufferGeometry());
  const burstPosition = new BufferAttribute(new Float32Array(12 * 3), 3);
  burstGeometry.setAttribute('position', burstPosition);
  const burst = new Points(burstGeometry, own(new PointsMaterial({
    color: 0xffa36c, size: 2.4, transparent: true, depthTest: false,
  })));
  burst.frustumCulled = false;
  camera.add(burst);

  const edge = new Mesh(nose, own(new MeshBasicMaterial({ color: 0x80ffe4, side: DoubleSide, depthTest: false })));
  edge.scale.set(4, 2.6, 1);
  edge.renderOrder = 3;
  camera.add(edge);

  return {
    paint(state: BoardingPilotState, milliseconds: number) {
      camera.position.set(state.x - WIDTH / 2, HEIGHT / 2 - state.y, CAMERA_SETBACK);
      instruments.update(state.hull);
      const next = state.rings.find(ring => ring.kind === 'required');
      for (const [ring, { group, rim }] of rings) {
        const depth = (ring.time - state.elapsed) * BOARDING_PILOT_FORWARD_SPEED;
        group.visible = depth >= 0 && depth <= VISIBLE_DEPTH && state.rings.includes(ring);
        group.position.z = -depth;
        if (ring.kind === 'required') rim.material = ring === next ? gate : distant;
      }
      for (const [piece, { group, body, outline, spin, roll }] of field) {
        const time = piece.time - state.elapsed;
        const depth = time * BOARDING_PILOT_FORWARD_SPEED;
        group.visible = depth < VISIBLE_DEPTH && state.debris.includes(piece);
        if (!group.visible) continue;
        group.position.z = -depth;
        body.rotation.z = roll + state.elapsed * spin;
        outline.visible = time <= 1.6 && Math.hypot(piece.x - state.x, piece.y - state.y) <= piece.radius + PILOT_RADIUS;
      }
      attack.visible = state.attack !== null;
      if (state.attack) {
        const point = boardingPilotAttackPosition(state.attack, state.elapsed);
        attack.position.set(point.x - WIDTH / 2, HEIGHT / 2 - point.y, -point.z);
        const warning = state.elapsed < state.attack.launchAt;
        projectile.visible = !warning;
        tail.visible = !warning;
        tail.scale.set(4, 9 + Math.sin(state.elapsed * 70) * 2, 4);
        projectile.scale.setScalar(state.attack.radius);
        projectile.rotation.z = state.attack.kind === 'probe' ? Math.PI / 4 : 0;
        warningHalo.scale.setScalar((warning ? 18 : 13) + 3 * Math.sin(state.elapsed * 35));
      }

      const edgeDepth = 90;
      const targetDepth = next ? (next.time - state.elapsed) * BOARDING_PILOT_FORWARD_SPEED + CAMERA_SETBACK : 1;
      const dx = next ? (next.x - state.x) * edgeDepth / targetDepth : 0;
      const dy = next ? (state.y - next.y) * edgeDepth / targetDepth : 0;
      const positionScale = Math.max(Math.abs(dx) / 73, Math.abs(dy) / 66);
      edge.visible = positionScale > 1;
      if (edge.visible) {
        edge.position.set(dx / positionScale, dy / positionScale, -edgeDepth);
        edge.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
      }

      const travel = state.elapsed * BOARDING_PILOT_FORWARD_SPEED;
      for (let i = 0; i < starCount; i++) {
        starPositions[i * 3 + 2] = -VISIBLE_DEPTH + (starOffsets[i] + travel) % VISIBLE_DEPTH;
      }
      starPosition.needsUpdate = true;
      for (let i = 0; i < 12; i++) {
        const angle = i * 2.39996;
        const z = -1200 + (travel + i * 179) % 1250;
        const x = Math.cos(angle) * (280 + i * 19);
        const y = Math.sin(angle) * (280 + i * 19);
        streakData.set([x, y, z, x, y, z - 34], i * 6);
      }
      streakPosition.needsUpdate = true;

      const impact = state.protectedUntil - 1.25;
      const age = state.elapsed - impact;
      burst.visible = age >= 0 && age < .28;
      if (burst.visible) {
        for (let i = 0; i < 12; i++) {
          const angle = i * 2.39996;
          const radius = (11 + i * .6) * (1 + age * 8);
          burstPosition.setXYZ(i, Math.cos(angle) * radius, Math.sin(angle) * radius, -70 + 70 * age);
        }
        burstPosition.needsUpdate = true;
        burst.material.opacity = 1 - age / .28;
      }

      viewport.render(camera, milliseconds);
    },
  };
}
