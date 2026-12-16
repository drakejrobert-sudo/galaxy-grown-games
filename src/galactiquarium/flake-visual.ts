import { chow, tank } from './definitions.ts';
import { clamp } from './rules.ts';

// Presentation only. Fish still pursue the fixed simulation point.
export function flakeVisual(id: number, y: number, life: number) {
  const age = clamp(chow[0].lifetime - life, 0, chow[0].lifetime);
  const settled = clamp((tank.floor - y) / 32, 0, 1);
  const wave = Math.sin(age * 4.7 + id * 2.1);
  const dissolve = 1 - clamp(life / 1.6, 0, 1);
  return {
    sway: wave * settled * 0.9, // percent of the tank's width
    tilt: wave * settled * 24,
    spread: dissolve * 4,
    opacity: 1 - dissolve * dissolve,
  };
}
