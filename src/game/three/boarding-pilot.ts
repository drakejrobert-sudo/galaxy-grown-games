import {
  advanceBoardingPilotFrame, boardingPilotRandom, createBoardingPilot, HEIGHT, WIDTH,
  type BoardingPilotState, type FlightConfig,
} from '../rules';
import { createPilotScene } from './pilot-scene';
import { createSpaceViewport } from './viewport';

interface PilotCallbacks {
  readInput(x: number, y: number): { x: number; y: number };
  onStep(state: BoardingPilotState): void;
  onTimingInterruption(): void;
  onFailure(): void;
}

export function prepareBoardingPilot3d(config: FlightConfig, seed: number, callbacks: PilotCallbacks) {
  const viewport = createSpaceViewport(WIDTH, HEIGHT, callbacks.onFailure);
  const state = createBoardingPilot(config, boardingPilotRandom(seed));
  try {
    const view = createPilotScene(viewport, state);
    view.paint(state, 0);
    let frame: number | undefined;
    let previous: number | undefined;
    let disposed = false;
    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      previous = undefined;
    }
    function tick(now: number) {
      frame = undefined;
      const milliseconds = previous === undefined ? 0 : now - previous;
      previous = now;
      if (milliseconds > 250) {
        stop();
        callbacks.onTimingInterruption();
        return;
      }
      try {
        if (milliseconds > 0) {
          advanceBoardingPilotFrame(state, config, callbacks.readInput, milliseconds);
        }
        view.paint(state, milliseconds);
      } catch {
        callbacks.onFailure();
        return;
      }
      if (!state.endReason && !disposed) frame = requestAnimationFrame(tick);
      callbacks.onStep(state);
    }
    return {
      attach(container: HTMLElement) {
        viewport.attach(container);
        view.paint(state, 0);
      },
      setActive(active: boolean) {
        if (!active) stop();
        else if (!disposed && frame === undefined) frame = requestAnimationFrame(tick);
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        stop();
        viewport.dispose();
      },
    };
  } catch (error) {
    viewport.dispose();
    throw error;
  }
}

export type BoardingPilot3d = ReturnType<typeof prepareBoardingPilot3d>;
