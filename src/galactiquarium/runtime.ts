import { createSpaceViewport } from '../game/three/viewport';
import { tank } from './definitions';
import { scene } from './scene';
import { clock, type Aquarium } from './rules';

export function mount(el: HTMLElement, s: Aquarium, update: () => void, failure: () => void) {
  const view = createSpaceViewport(tank.width, tank.height, failure);
  const advance = clock(s);
  let frame: number | undefined, previous: number | undefined;
  let disposed = false;
  try {
    const paint = scene(view);
    view.attach(el);
    paint(s, 0);
    function loop(now: number) {
      frame = undefined;
      if (disposed || s.status !== 'running') return;
      const ms = previous === undefined ? 0 : now - previous;
      previous = now;
      advance(ms);
      try { paint(s, ms); } catch { failure(); return; }
      update();
      if (!disposed && s.status === 'running') frame = requestAnimationFrame(loop);
    }
    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = previous = undefined;
    }
    return {
      stop,
      play() {
        if (!disposed && frame === undefined) frame = requestAnimationFrame(loop);
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        stop();
        view.dispose();
      },
    };
  } catch (error) {
    view.dispose();
    throw error;
  }
}
