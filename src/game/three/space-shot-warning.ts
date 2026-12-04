import { PILOT_RADIUS, type EnemyShot, type SpaceBattlePilotState } from '../rules';

const WARNING_SECONDS = 0.9;
const WINDOW_EDGE = 0.94;
type PilotPosition = Pick<SpaceBattlePilotState, 'x' | 'y' | 'invulnerable'>;
export type WarningEdge = 'left' | 'right' | 'top' | 'bottom';

/** A visual cue for the existing collision circle, assuming the pilot holds position. */
export function offscreenShotWarning(
  pilot: PilotPosition,
  shot: EnemyShot,
  projection: { x: number; y: number; inFront: boolean },
): WarningEdge | null {
  const side = Math.abs(projection.x);
  // The diagonal canopy braces also hide the corners of the viewport.
  const top = Math.min(WINDOW_EDGE, 1 - Math.max(0, side - 0.73) * 0.21 / 0.27);
  const bottom = Math.max(-WINDOW_EDGE, -1 + Math.max(0, side - 0.39) * 0.24 / 0.61);
  if (projection.inFront && side <= WINDOW_EDGE && projection.y >= bottom && projection.y <= top) return null;

  const dx = shot.x - pilot.x;
  const dy = shot.y - pilot.y;
  const radius = shot.radius + PILOT_RADIUS;
  const speedSquared = shot.vx ** 2 + shot.vy ** 2;
  const approach = dx * shot.vx + dy * shot.vy;
  if (speedSquared === 0 || approach >= 0) return null;
  const discriminant = approach ** 2 - speedSquared * (dx ** 2 + dy ** 2 - radius ** 2);
  if (discriminant < 0) return null;
  const contact = Math.max(0, (-approach - Math.sqrt(discriminant)) / speedSquared);
  if (contact > WARNING_SECONDS || pilot.invulnerable > contact) return null;

  if (!projection.inFront) {
    if (Math.abs(dx) <= radius) return 'bottom';
    return dx < 0 ? 'left' : 'right';
  }
  if (side >= Math.abs(projection.y)) return projection.x < 0 ? 'left' : 'right';
  return projection.y < 0 ? 'bottom' : 'top';
}
