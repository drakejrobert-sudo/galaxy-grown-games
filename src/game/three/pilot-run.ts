import type { SpaceViewport } from './viewport';

export interface PilotCallbacks<State> {
  readInput(x: number, y: number): { x: number; y: number };
  onStep(state: State): void;
  onTimingInterruption(): void;
  onFailure(): void;
}

export function createPilotRun<State>(
  viewport: SpaceViewport, state: State, callbacks: PilotCallbacks<State>,
  advance: (milliseconds: number) => void, paint: (milliseconds: number) => void, finished: () => boolean,
) {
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
      paint(milliseconds);
    } catch {
      callbacks.onFailure();
      return;
    }
    if (!finished() && !disposed) frame = requestAnimationFrame(tick);
    callbacks.onStep(state);
  }

  return {
    attach(container: HTMLElement) {
      viewport.attach(container);
      paint(0);
    },
    setActive(active: boolean) {
      if (!active) stop();
      else if (!disposed && !finished() && frame === undefined) frame = requestAnimationFrame(tick);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      viewport.dispose();
    },
  };
}

export type PilotRun = ReturnType<typeof createPilotRun> & {
  pointerDestination?: (point: { x: number; y: number }) => { x: number; y: number };
};
