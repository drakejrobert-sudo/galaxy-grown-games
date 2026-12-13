import { tank } from './definitions';
import { clamp, type Point } from './rules';

export function controls(el: HTMLElement, act: (p: Point, radius: number) => void, signal: AbortSignal) {
  const cursor = el.querySelector<HTMLElement>('.cursor')!;
  const pos = { x: tank.width / 2, y: tank.height / 2 };
  let pointer: number | undefined;
  const radius = () => Math.max(25, 23 * tank.width / el.getBoundingClientRect().width);
  el.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    cursor.hidden = true;
  }, { signal });
  el.addEventListener('pointerup', e => {
    if (e.pointerId !== pointer) return;
    pointer = undefined;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (x >= 0 && y >= 0 && x <= 1 && y <= 1) act({ x: x * tank.width, y: y * tank.height }, radius());
  }, { signal });
  function clear() { pointer = undefined; }
  el.addEventListener('lostpointercapture', clear, { signal });
  el.addEventListener('pointercancel', clear, { signal });
  window.addEventListener('resize', clear, { signal });
  el.addEventListener('keydown', e => {
    const key = e.key.toLowerCase();
    const keys: Record<string, number[]> = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
    if (key === ' ' || key === 'enter') {
      e.preventDefault();
      if (!e.repeat) act(pos, radius());
    } else if (Object.hasOwn(keys, key)) {
      e.preventDefault();
      pos.x = clamp(pos.x + keys[key][0] * 24, 0, tank.width);
      pos.y = clamp(pos.y + keys[key][1] * 24, 0, tank.height);
    } else return;
    cursor.hidden = false;
    cursor.style.left = pos.x / tank.width * 100 + '%';
    cursor.style.top = pos.y / tank.height * 100 + '%';
  }, { signal });
  return clear;
}
