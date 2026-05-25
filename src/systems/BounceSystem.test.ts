import { describe, it, expect } from 'vitest';
import { computeBounce } from './BounceSystem.ts';
import { DEFAULT_BOUNCE_CONFIG, type BounceConfig } from '../data/bounceConfig.ts';
import { DEG2RAD } from '../core/math.ts';

const SPEED = 600;

function mag(v: { vx: number; vy: number }): number {
  return Math.sqrt(v.vx * v.vx + v.vy * v.vy);
}

describe('computeBounce', () => {
  it('center hit launches straight up', () => {
    const v = computeBounce(0, SPEED, DEFAULT_BOUNCE_CONFIG);
    expect(v.vx).toBeCloseTo(0, 5);
    expect(v.vy).toBeCloseTo(-SPEED, 5);
  });

  it('always exits upward (negative vy)', () => {
    for (const off of [-1, -0.5, 0, 0.3, 1]) {
      expect(computeBounce(off, SPEED, DEFAULT_BOUNCE_CONFIG).vy).toBeLessThan(0);
    }
  });

  it('positive offset goes right, negative goes left', () => {
    expect(computeBounce(0.5, SPEED, DEFAULT_BOUNCE_CONFIG).vx).toBeGreaterThan(0);
    expect(computeBounce(-0.5, SPEED, DEFAULT_BOUNCE_CONFIG).vx).toBeLessThan(0);
  });

  it('preserves speed magnitude across the whole offset range', () => {
    for (let off = -1; off <= 1.0001; off += 0.1) {
      expect(mag(computeBounce(off, SPEED, DEFAULT_BOUNCE_CONFIG))).toBeCloseTo(SPEED, 3);
    }
  });

  it('clamps offsets beyond [-1, 1]', () => {
    const atEdge = computeBounce(1, SPEED, DEFAULT_BOUNCE_CONFIG);
    const beyond = computeBounce(5, SPEED, DEFAULT_BOUNCE_CONFIG);
    expect(beyond.vx).toBeCloseTo(atEdge.vx, 5);
    expect(beyond.vy).toBeCloseTo(atEdge.vy, 5);
  });

  it('linear curve maps offset directly to a fraction of maxAngle', () => {
    const cfg: BounceConfig = { maxAngle: 75 * DEG2RAD, curve: 'linear', minVertical: 0 };
    const v = computeBounce(0.5, SPEED, cfg);
    const expectedAngle = 0.5 * cfg.maxAngle;
    expect(v.vx).toBeCloseTo(SPEED * Math.sin(expectedAngle), 3);
    expect(v.vy).toBeCloseTo(-SPEED * Math.cos(expectedAngle), 3);
  });

  it('enforces the minimum vertical component on extreme edge hits', () => {
    // Big maxAngle + linear + a hard edge hit would otherwise go near-horizontal.
    const cfg: BounceConfig = { maxAngle: 89 * DEG2RAD, curve: 'linear', minVertical: 0.25 };
    const v = computeBounce(1, SPEED, cfg);
    expect(-v.vy).toBeGreaterThanOrEqual(0.25 * SPEED - 1e-6);
    expect(mag(v)).toBeCloseTo(SPEED, 3); // still preserves speed
  });
});
