import { describe, it, expect } from 'vitest';
import { circleVsAabb, reflect, type Aabb } from './collision.ts';

const box: Aabb = { minX: 0, minY: 0, maxX: 100, maxY: 40 };

describe('circleVsAabb', () => {
  it('returns null when clearly separated', () => {
    expect(circleVsAabb(200, 200, 10, box)).toBeNull();
  });

  it('detects a hit on the top face with an upward normal', () => {
    // Circle centered above the box, just overlapping the top edge.
    const hit = circleVsAabb(50, -5, 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.nx).toBeCloseTo(0, 5);
    expect(hit!.ny).toBeCloseTo(-1, 5);
    expect(hit!.depth).toBeCloseTo(5, 5);
  });

  it('detects a hit on the right face with a rightward normal', () => {
    const hit = circleVsAabb(105, 20, 10, box);
    expect(hit).not.toBeNull();
    expect(hit!.nx).toBeCloseTo(1, 5);
    expect(hit!.ny).toBeCloseTo(0, 5);
  });

  it('resolves a center-inside overlap along the least-penetration axis', () => {
    // Center near the top edge inside the box -> should push up.
    const hit = circleVsAabb(50, 5, 8, box);
    expect(hit).not.toBeNull();
    expect(hit!.ny).toBe(-1);
    expect(hit!.nx).toBe(0);
  });

  it('produces a corner normal when nearest to a corner', () => {
    const hit = circleVsAabb(-4, -4, 10, box);
    expect(hit).not.toBeNull();
    // Both components negative and roughly diagonal.
    expect(hit!.nx).toBeLessThan(0);
    expect(hit!.ny).toBeLessThan(0);
    expect(Math.hypot(hit!.nx, hit!.ny)).toBeCloseTo(1, 5);
  });
});

describe('reflect', () => {
  it('reflects a downward velocity off a top face to upward', () => {
    const r = reflect(0, 5, 0, -1);
    expect(r.vx).toBeCloseTo(0, 5);
    expect(r.vy).toBeCloseTo(-5, 5);
  });

  it('reflects horizontally off a side wall', () => {
    const r = reflect(3, 4, 1, 0);
    expect(r.vx).toBeCloseTo(-3, 5);
    expect(r.vy).toBeCloseTo(4, 5);
  });

  it('preserves magnitude', () => {
    const r = reflect(3, 4, Math.SQRT1_2, -Math.SQRT1_2);
    expect(Math.hypot(r.vx, r.vy)).toBeCloseTo(5, 5);
  });
});
