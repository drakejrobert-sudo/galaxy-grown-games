import { advanceAsteroidPilotFrame, createFlight, HEIGHT, pilotCourseRandom, WIDTH, type FlightConfig, type FlightState } from '../rules';
import { createAsteroidPilotScene } from './asteroid-pilot-scene';
import { createPilotRun, type PilotCallbacks } from './pilot-run';
import { createSpaceViewport } from './viewport';

export function prepareAsteroidPilot3d(config: FlightConfig, seed: number, callbacks: PilotCallbacks<FlightState>) {
  const viewport = createSpaceViewport(WIDTH, HEIGHT, callbacks.onFailure);
  try {
    const state = createFlight();
    const random = pilotCourseRandom(seed);
    const view = createAsteroidPilotScene(viewport, config.naturalOne);
    view.paint(state, 0);
    const run = createPilotRun(viewport, state, callbacks,
      milliseconds => advanceAsteroidPilotFrame(state, config, callbacks.readInput, milliseconds, random),
      milliseconds => view.paint(state, milliseconds), () => state.finished);
    return { ...run, pointerDestination: view.pointerDestination };
  } catch (error) {
    viewport.dispose();
    throw error;
  }
}
