import { MODIFIERS, type ModifierDef } from '../data/modifiers.ts';
import type { Rng } from '../core/Rng.ts';

// Builds a draft of `count` distinct modifier choices, seeded so the same run
// state always yields the same options (daily-seed / leaderboard integrity).
// A modifier is eligible if it's repeatable or not already owned. Rerolling is
// just calling this again with the same rng — it advances, so options change.
export function generateDraft(rng: Rng, ownedIds: readonly string[], count: number): ModifierDef[] {
  const eligible = MODIFIERS.filter((m) => m.repeatable || !ownedIds.includes(m.id));
  return rng.shuffle(eligible).slice(0, count);
}
