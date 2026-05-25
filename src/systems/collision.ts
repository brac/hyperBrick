import { clamp } from '../core/math.ts';

// Axis-aligned bounding box (absolute edges).
export interface Aabb {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

// Result of a circle-vs-AABB overlap test. The normal points FROM the box TOWARD
// the circle center, and `depth` is how far to push the circle out along it.
export interface Hit {
  nx: number;
  ny: number;
  depth: number;
}

// Detects overlap between a circle and an AABB. Returns null when separated.
//
// When the center is outside the box we use the closest-point normal (handles
// faces and corners correctly). When the center is inside the box (deep
// penetration / tunneling recovery) we resolve along the axis of least
// penetration — the classic, predictable brick-breaker response.
export function circleVsAabb(cx: number, cy: number, r: number, box: Aabb): Hit | null {
  const closestX = clamp(cx, box.minX, box.maxX);
  const closestY = clamp(cy, box.minY, box.maxY);
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq > r * r) return null;

  // Center outside the box: normal is the direction from the closest edge point.
  if (distSq > 1e-9) {
    const dist = Math.sqrt(distSq);
    return { nx: dx / dist, ny: dy / dist, depth: r - dist };
  }

  // Center inside the box: pick the face with the least penetration to exit.
  const left = cx - box.minX;
  const right = box.maxX - cx;
  const top = cy - box.minY;
  const bottom = box.maxY - cy;
  const min = Math.min(left, right, top, bottom);

  if (min === left) return { nx: -1, ny: 0, depth: left + r };
  if (min === right) return { nx: 1, ny: 0, depth: right + r };
  if (min === top) return { nx: 0, ny: -1, depth: top + r };
  return { nx: 0, ny: 1, depth: bottom + r };
}

// Reflects a velocity about a unit normal: v' = v - 2(v·n)n.
// Magnitude is preserved, so the ball's speed is unchanged by a reflection.
export function reflect(
  vx: number,
  vy: number,
  nx: number,
  ny: number,
): { vx: number; vy: number } {
  const dot = vx * nx + vy * ny;
  return { vx: vx - 2 * dot * nx, vy: vy - 2 * dot * ny };
}
