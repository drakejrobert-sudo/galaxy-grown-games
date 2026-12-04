import {
  advanceBoardingPilotFrame, pilotCourseRandom, createBoardingPilot,
  type BoardingPilotState, type FlightConfig,
} from '../rules';
import { prepareThreeFlight, type FlightCallbacks } from './flight';
import { createPilotScene } from './pilot-scene';

export function prepareBoardingPilot3d(config: FlightConfig, seed: number, callbacks: FlightCallbacks<BoardingPilotState>) {
  const state = createBoardingPilot(config, pilotCourseRandom(seed));
  return prepareThreeFlight(state, callbacks, createPilotScene,
    milliseconds => advanceBoardingPilotFrame(state, config, callbacks.readInput, milliseconds),
    () => state.endReason !== null);
}
