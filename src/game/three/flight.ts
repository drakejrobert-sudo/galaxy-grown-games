import { HEIGHT, WIDTH } from '../rules';
import { createSpaceViewport, type SpaceViewport } from './viewport';

export interface FlightCallbacks<State> {
  readInput(x: number, y: number): { x: number; y: number };
  onStep(state: State): void;
  onTimingInterruption(): void;
  onFailure(): void;
}

export function prepareThreeFlight<State>(
  state: State,
  callbacks: Omit<FlightCallbacks<State>, 'readInput'>,
  createView: (viewport: SpaceViewport, state: State) => { paint(state: State, milliseconds: number): void },
  advance: (milliseconds: number) => void,
  ended: () => boolean,
) {
  const viewport = createSpaceViewport(WIDTH, HEIGHT, callbacks.onFailure);
  try {
    const view = createView(viewport, state);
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
        if (milliseconds > 0) advance(milliseconds);
        view.paint(state, milliseconds);
      } catch {
        callbacks.onFailure();
        return;
      }
      if (!ended() && !disposed) frame = requestAnimationFrame(tick);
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

export type ThreeFlight = ReturnType<typeof prepareThreeFlight>;
