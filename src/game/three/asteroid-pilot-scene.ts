import {
  AmbientLight, BufferGeometry, Color, ConeGeometry, DirectionalLight,
  DodecahedronGeometry, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Plane, PlaneGeometry,
  Points, PointsMaterial, Raycaster, RingGeometry, Vector2, Vector3,
} from 'three';
import { asteroidPilotSideWarning, HEIGHT, PILOT_RADIUS, WIDTH, type FlightState } from '../rules';
import type { SpaceViewport } from './viewport';

export function asteroidPilotCamera() {
  const camera = new PerspectiveCamera(40, WIDTH / HEIGHT, 20, 2600);
  camera.position.set(0, 880, 390);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

/** Map a point on the fitted canvas back to the same plane used by the hit rules. */
export function asteroidPilotPointer(camera: PerspectiveCamera) {
  const ray = new Raycaster();
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  const normalized = new Vector2();
  const intersection = new Vector3();
  return ({ x, y }: { x: number; y: number }) => {
    normalized.set(2 * Math.max(0, Math.min(WIDTH, x)) / WIDTH - 1,
      1 - 2 * Math.max(0, Math.min(HEIGHT, y)) / HEIGHT);
    ray.setFromCamera(normalized, camera);
    ray.ray.intersectPlane(ground, intersection);
    return {
      x: Math.max(0, Math.min(WIDTH, intersection.x + WIDTH / 2)),
      y: Math.max(0, Math.min(HEIGHT, intersection.z + HEIGHT / 2)),
    };
  };
}

export function createAsteroidPilotScene(viewport: SpaceViewport, naturalOne: boolean) {
  const { scene } = viewport;
  const camera = asteroidPilotCamera();
  scene.background = new Color(0x060e1d);
  scene.add(new AmbientLight(0xbbc8ff, 1.25));
  const key = new DirectionalLight(0xffdbc2, 2.35);
  key.position.set(-220, 420, -320);
  scene.add(key);

  const stars: number[] = [];
  for (let index = 0; index < 165; index++) {
    stars.push((index * 193 % 1523) - 760, -50, (index * 373 % 1559) - 780);
  }
  const starGeometry = viewport.own(new BufferGeometry());
  starGeometry.setAttribute('position', new Float32BufferAttribute(stars, 3));
  scene.add(new Points(starGeometry, viewport.own(new PointsMaterial({ color: 0x8fadcc, size: 2.7 }))));

  const floor = new Mesh(viewport.own(new PlaneGeometry(WIDTH, HEIGHT)),
    viewport.own(new MeshBasicMaterial({ color: 0x102538, transparent: true, opacity: 0.82 })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.5;
  scene.add(floor);

  const border: number[] = [], grid: number[] = [];
  for (let x = -WIDTH / 2; x <= WIDTH / 2; x += 60) {
    (Math.abs(x) === WIDTH / 2 ? border : grid).push(x, 0, -HEIGHT / 2, x, 0, HEIGHT / 2);
  }
  for (let z = -HEIGHT / 2; z <= HEIGHT / 2; z += 70) {
    (Math.abs(z) === HEIGHT / 2 ? border : grid).push(-WIDTH / 2, 0, z, WIDTH / 2, 0, z);
  }
  function lineGeometry(vertices: number[]) {
    return viewport.own(new BufferGeometry()).setAttribute('position', new Float32BufferAttribute(vertices, 3));
  }
  scene.add(new LineSegments(lineGeometry(grid), viewport.own(new LineBasicMaterial({ color: 0x263f56 }))));
  scene.add(new LineSegments(lineGeometry(border), viewport.own(new LineBasicMaterial({ color: 0x6996af }))));

  const ring = viewport.own(new RingGeometry(0.9, 1, 32));
  ring.rotateX(-Math.PI / 2);
  const ship = new Group();
  const footprint = new Mesh(ring, viewport.own(new MeshBasicMaterial({ color: 0x82f3f9 })));
  footprint.scale.setScalar(PILOT_RADIUS);
  footprint.position.y = 0.5;
  const hull = new Mesh(viewport.own(new ConeGeometry(1, 1, 3)),
    viewport.own(new MeshLambertMaterial({ color: 0xc7e6ff })));
  hull.rotation.x = -Math.PI / 2;
  hull.scale.set(14, 27, 7);
  hull.position.y = 5;
  const engine = new Mesh(viewport.own(new PlaneGeometry(7, 13)),
    viewport.own(new MeshBasicMaterial({ color: naturalOne ? 0xffac64 : 0x69e4f5 })));
  engine.rotation.x = -Math.PI / 2;
  engine.position.set(0, 1, 13);
  ship.add(footprint, engine, hull);
  scene.add(ship);

  const asteroidGeometry = viewport.own(new DodecahedronGeometry(1));
  const asteroidMaterial = viewport.own(new MeshLambertMaterial({ color: 0xac846d }));
  const asteroidRing = viewport.own(new MeshBasicMaterial({ color: 0xc89377 }));
  const arrow = lineGeometry([
    -6, 0, -8, 1, 0, 0, 1, 0, 0, -6, 0, 8,
     1, 0, -8, 8, 0, 0, 8, 0, 0, 1, 0, 8,
  ]);
  const warningBacking = viewport.own(new PlaneGeometry(24, 30));
  warningBacking.rotateX(-Math.PI / 2);
  const warningFill = viewport.own(new MeshBasicMaterial({ color: 0x3d290e }));
  const warningRing = viewport.own(new LineBasicMaterial({ color: 0xffca75 }));

  const rocks: { group: Group; rock: Mesh; warning: Group }[] = [];
  function makeRock() {
    const group = new Group();
    const rock = new Mesh(asteroidGeometry, asteroidMaterial);
    group.add(new Mesh(ring, asteroidRing), rock);
    const warning = new Group();
    const chevrons = new LineSegments(arrow, warningRing);
    chevrons.position.y = 0.6;
    warning.add(new Mesh(warningBacking, warningFill), chevrons);
    scene.add(group, warning);
    return { group, rock, warning };
  }

  return {
    pointerDestination: asteroidPilotPointer(camera),
    paint(state: FlightState, milliseconds: number) {
      ship.position.set(state.x - WIDTH / 2, 0, state.y - HEIGHT / 2);
      footprint.material.color.setHex(state.invulnerable > 0 ? 0xffd392 : 0x82f3f9);
      state.asteroids.forEach((asteroid, index) => {
        const { group, rock, warning } = rocks[index] ?? (rocks[index] = makeRock());
        const side = asteroidPilotSideWarning(asteroid);
        warning.visible = side !== undefined;
        if (side) {
          warning.position.set(side.x - WIDTH / 2, 0.8, side.y - HEIGHT / 2);
          warning.scale.x = side.side === 'left' ? 1 : -1;
        }
        const { x, y, radius } = asteroid;
        group.visible = !side && x + radius >= 0 && x - radius <= WIDTH && y + radius >= 0 && y - radius <= HEIGHT;
        group.position.set(x - WIDTH / 2, 0.8, y - HEIGHT / 2);
        group.scale.setScalar(radius);
        rock.rotation.set(0.5, asteroid.rotation ?? 0, 0.42);
      });
      for (let index = state.asteroids.length; index < rocks.length; index++) {
        rocks[index].group.visible = false;
        rocks[index].warning.visible = false;
      }
      viewport.render(camera, milliseconds);
    },
  };
}
