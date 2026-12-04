import type { InputFrame } from '../input';
import {
  advanceBoardingLifePractice, createBoardingLifePractice, type BoardingInput, type BoardingState,
} from '../rules';
import { prepareThreeFlight, type FlightCallbacks } from './flight';
import { createLifeCorridor } from './life-corridor';

interface PracticeCallbacks extends Omit<FlightCallbacks<BoardingState>, 'readInput'> {
  readFrame(): InputFrame<BoardingInput>;
}

export function prepareBoardingLifePractice3d(callbacks: PracticeCallbacks) {
  const state = createBoardingLifePractice();
  return prepareThreeFlight(
    state, callbacks, createLifeCorridor,
    (milliseconds) => advanceBoardingLifePractice(state, callbacks.readFrame(), milliseconds),
    () => state.finished,
  );
}
