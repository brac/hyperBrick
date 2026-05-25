import { describe, it, expect } from 'vitest';
import { Rng, seedFromString } from './Rng.ts';

describe('Rng', () => {
  it('produces an identical sequence for the same seed', () => {
    const a = new Rng(12345);
    const b = new Rng(12345);
    const seqA = Array.from({ length: 100 }, () => a.next());
    const seqB = Array.from({ length: 100 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = new Rng(1);
    const b = new Rng(2);
    expect(a.next()).not.toBe(b.next());
  });

  it('next() stays within [0, 1)', () => {
    const r = new Rng(99);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('int(n) stays within [0, n)', () => {
    const r = new Rng(7);
    for (let i = 0; i < 1000; i++) {
      const v = r.int(6);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(6);
      expect(Number.isInteger(v)).toBe(true);
    }
  });

  it('intRange is inclusive on both ends', () => {
    const r = new Rng(42);
    let sawMin = false;
    let sawMax = false;
    for (let i = 0; i < 2000; i++) {
      const v = r.intRange(3, 5);
      expect(v).toBeGreaterThanOrEqual(3);
      expect(v).toBeLessThanOrEqual(5);
      if (v === 3) sawMin = true;
      if (v === 5) sawMax = true;
    }
    expect(sawMin).toBe(true);
    expect(sawMax).toBe(true);
  });

  it('reset() restores the original sequence', () => {
    const r = new Rng(555);
    const first = [r.next(), r.next(), r.next()];
    r.reset();
    const second = [r.next(), r.next(), r.next()];
    expect(first).toEqual(second);
  });

  it('snapshot()/restore() round-trips state', () => {
    const r = new Rng(808);
    r.next();
    r.next();
    const snap = r.snapshot();
    const expected = [r.next(), r.next(), r.next()];
    r.restore(snap);
    expect([r.next(), r.next(), r.next()]).toEqual(expected);
  });

  it('shuffle is deterministic and preserves elements', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const a = new Rng(2024).shuffle(input);
    const b = new Rng(2024).shuffle(input);
    expect(a).toEqual(b);
    expect(a.slice().sort((x, y) => x - y)).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); // unchanged
  });

  it('seedFromString is stable and case-sensitive', () => {
    expect(seedFromString('2026-05-24')).toBe(seedFromString('2026-05-24'));
    expect(seedFromString('abc')).not.toBe(seedFromString('Abc'));
  });
});
