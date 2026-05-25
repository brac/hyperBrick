// Single seeded PRNG for the whole game. Every system that needs randomness
// must take an Rng instance — never call Math.random(). This is what makes a
// run reproducible from its seed (required for daily seeds + leaderboards).
//
// Algorithm: mulberry32. Fast, tiny, good enough distribution for a game,
// and trivially serializable (state is a single 32-bit integer).

export class Rng {
  private state: number;
  readonly seed: number;

  constructor(seed: number) {
    // Coerce to uint32 so behavior is identical regardless of input shape.
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  // Reset back to the original seed — useful for replays and tests.
  reset(): void {
    this.state = this.seed;
  }

  // Capture/restore internal state (for save files mid-run, replay scrubbing).
  snapshot(): number {
    return this.state;
  }

  restore(state: number): void {
    this.state = state >>> 0;
  }

  // Core generator: float in [0, 1).
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Float in [min, max).
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  // Integer in [0, n). Returns 0 for n <= 0.
  int(n: number): number {
    if (n <= 0) return 0;
    return Math.floor(this.next() * n);
  }

  // Integer in [min, max] inclusive.
  intRange(min: number, max: number): number {
    return min + this.int(max - min + 1);
  }

  // Random element of a non-empty array.
  pick<T>(arr: readonly T[]): T {
    return arr[this.int(arr.length)];
  }

  // True with probability p (clamped to [0, 1]).
  chance(p: number): boolean {
    return this.next() < p;
  }

  // Fisher-Yates shuffle returning a new array (does not mutate input).
  shuffle<T>(arr: readonly T[]): T[] {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
}

// Derive a stable 32-bit seed from a string (e.g. a daily-seed date like
// "2026-05-24"). Uses a small FNV-1a variant so the same string always maps
// to the same numeric seed across machines.
export function seedFromString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
