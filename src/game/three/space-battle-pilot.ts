import {
  advanceSpaceBattlePilotFrame, createSpaceBattlePilot, pilotCourseRandom,
  type FlightConfig, type SpaceBattlePilotState,
} from '../rules';
import { prepareThreeFlight, type FlightCallbacks } from './flight';
import { createSpaceBattlePilotView } from './space-battle-view';

export function prepareSpaceBattlePilot3d(config: FlightConfig, seed: number, callbacks: FlightCallbacks<SpaceBattlePilotState>) {
  const state = createSpaceBattlePilot();
  const random = pilotCourseRandom(seed);
  return prepareThreeFlight(state, callbacks, createSpaceBattlePilotView,
    milliseconds => advanceSpaceBattlePilotFrame(state, config, callbacks.readInput, milliseconds, random),
    () => state.finished);
}
