import type { Run } from '../state/GameState.ts';

// Starting archetypes (DESIGN §8). `apply` runs once at run start, before the
// first stage loads, mutating the run's mods / paddle. Later classes are gated
// by meta-progression (Phase 7); for now all are available.
export interface PaddleClass {
  id: string;
  name: string;
  description: string;
  apply: (run: Run) => void;
}

export const CLASSES: PaddleClass[] = [
  {
    id: 'standard',
    name: 'Standard',
    description: 'No bonus, no penalty. The honest baseline.',
    apply: () => {},
  },
  {
    id: 'splitter',
    name: 'Splitter',
    description: 'Start every stage with 2 balls. Slightly narrower paddle.',
    apply: (r) => {
      r.state.mods.extraStartBalls += 1;
      r.state.paddle.baseWidth *= 0.85;
    },
  },
  {
    id: 'heavyweight',
    name: 'Heavyweight',
    description: 'Start with a Heavy ball. Slower horizontal paddle speed.',
    apply: (r) => {
      r.state.mods.heavy = true;
      r.state.mods.ballSpeedMul *= 0.85;
      r.state.mods.horizontalSpeedMul *= 0.8;
    },
  },
  {
    id: 'trickster',
    name: 'Trickster',
    description: 'One free reroll on every draft. No starting modifier.',
    apply: (r) => {
      r.state.mods.freeRerollsPerDraft += 1;
    },
  },
  {
    id: 'magnetar',
    name: 'Magnetar',
    description: 'Start with a Magnetic paddle. Balls launch at a fixed angle.',
    apply: (r) => {
      r.state.mods.magnetic = true;
      r.state.mods.fixedLaunch = true;
    },
  },
];
