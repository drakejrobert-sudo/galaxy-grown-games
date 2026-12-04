import {
  advanceBoardingPilotFrame, createBoardingPilot, pilotCourseRandom, HEIGHT, WIDTH,
  type BoardingPilotState, type FlightConfig,
} from '../rules';
import { createPilotScene } from './pilot-scene';
import { createPilotRun, type PilotCallbacks } from './pilot-run';
import { createSpaceViewport } from './viewport';

export function prepareBoardingPilot3d(config: FlightConfig, seed: number, callbacks: PilotCallbacks<BoardingPilotState>) {
  const viewport = createSpaceViewport(WIDTH, HEIGHT, callbacks.onFailure);
  try {
    const state = createBoardingPilot(config, pilotCourseRandom(seed));
    const view = createPilotScene(viewport, state);
    view.paint(state, 0);
    return createPilotRun(viewport, state, callbacks,
      milliseconds => advanceBoardingPilotFrame(state, config, callbacks.readInput, milliseconds),
      milliseconds => view.paint(state, milliseconds), () => state.endReason !== null);
  } catch (error) {
    viewport.dispose();
    throw error;
  }
}
