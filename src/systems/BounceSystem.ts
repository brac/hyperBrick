import { clamp } from '../core/math.ts';
import { shapeOffset, type BounceConfig } from '../data/bounceConfig.ts';

export interface Velocity {
  vx: number;
  vy: number;
}

// The canonical paddle bounce (DESIGN §19). Given the normalized contact offset
// (-1 at the left edge, +1 at the right edge) and the ball's speed magnitude,
// returns a velocity that always points upward (negative Y) at an angle set by
// the shaping curve. Speed magnitude is preserved; only direction changes.
export function computeBounce(offsetRaw: number, speed: number, config: BounceConfig): Velocity {
  const offset = clamp(offsetRaw, -1, 1);
  const shaped = shapeOffset(offset, config.curve);
  const exitAngle = shaped * config.maxAngle; // angle from vertical

  let vx = speed * Math.sin(exitAngle);
  let vy = -speed * Math.cos(exitAngle); // up is negative Y

  // Enforce a minimum vertical component so extreme edge hits don't produce a
  // near-horizontal ball that endlessly ping-pongs the side walls (§19).
  const minVy = config.minVertical * speed;
  if (-vy < minVy) {
    vy = -minVy;
    // Rebuild horizontal component to preserve the speed magnitude exactly.
    const horiz = Math.sqrt(Math.max(0, speed * speed - vy * vy));
    vx = Math.sign(vx || offset || 1) * horiz;
  }

  return { vx, vy };
}
