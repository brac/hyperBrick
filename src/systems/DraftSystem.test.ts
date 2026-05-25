import { describe, it, expect } from 'vitest';
import { generateDraft } from './DraftSystem.ts';
import { MODIFIERS } from '../data/modifiers.ts';
import { Rng } from '../core/Rng.ts';

describe('generateDraft', () => {
  it('is deterministic for the same seed and ownership', () => {
    const a = generateDraft(new Rng(42), [], 3).map((m) => m.id);
    const b = generateDraft(new Rng(42), [], 3).map((m) => m.id);
    expect(a).toEqual(b);
  });

  it('returns the requested number of distinct options', () => {
    const draft = generateDraft(new Rng(7), [], 4);
    expect(draft).toHaveLength(4);
    expect(new Set(draft.map((m) => m.id)).size).toBe(4);
  });

  it('never offers an owned non-repeatable modifier', () => {
    // Own every non-repeatable id; only repeatable ones should remain offerable.
    const ownedNonRepeatable = MODIFIERS.filter((m) => !m.repeatable).map((m) => m.id);
    for (let seed = 0; seed < 50; seed++) {
      const draft = generateDraft(new Rng(seed), ownedNonRepeatable, 3);
      for (const m of draft) expect(m.repeatable).toBe(true);
    }
  });

  it('rerolling advances the rng and changes the options', () => {
    const rng = new Rng(99);
    const first = generateDraft(rng, [], 3).map((m) => m.id);
    const reroll = generateDraft(rng, [], 3).map((m) => m.id);
    expect(reroll).not.toEqual(first);
  });

  it('caps at the number of eligible modifiers', () => {
    const repeatableOnly = MODIFIERS.filter((m) => m.repeatable);
    const ownedNonRepeatable = MODIFIERS.filter((m) => !m.repeatable).map((m) => m.id);
    const draft = generateDraft(new Rng(1), ownedNonRepeatable, 99);
    expect(draft.length).toBe(repeatableOnly.length);
  });
});
