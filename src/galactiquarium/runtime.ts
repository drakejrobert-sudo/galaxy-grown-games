import { createSpaceViewport } from '../game/three/viewport';
import { aquariums, tank } from './definitions';
import { scene } from './scene';
import { clock, type Aquarium } from './rules';

export function mount(el: HTMLElement, s: Aquarium, update: () => void, failure: () => void) {
  const view = createSpaceViewport(tank.width, tank.height, failure);
  const advance = clock(s);
  let frame: number | undefined, previous: number | undefined;
  let disposed = false;
  try {
    const paint = scene(view, s.aquarium);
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
      photograph() {
        // The winning purchase ends the simulation between frames. Paint it
        // before releasing WebGL and retain only a flat image for the result.
        paint(s, 0);
        const image = document.createElement('canvas');
        image.width = tank.width;
        image.height = tank.height;
        image.getContext('2d')?.drawImage(el.querySelector('canvas')!, 0, 0, image.width, image.height);
        image.setAttribute('aria-label', 'The completed ' + aquariums[s.aquarium].project + ' in ' + aquariums[s.aquarium].name);
        return image;
      },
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
