import type { Run } from '../state/GameState.ts';
import { DEG2RAD } from '../core/math.ts';

export type ModifierCategory = 'ball' | 'paddle' | 'run' | 'curse';

export interface ModifierDef {
  id: string;
  name: string;
  description: string;
  category: ModifierCategory;
  // May be drafted more than once (stacking effects like Splitting/Wider).
  repeatable: boolean;
  apply: (run: Run) => void;
}

// The full modifier pool. `apply` mutates the run's mods (and occasionally other
// run state like paddle base width, bounce config, or reroll charges). Keeping
// effects as data here mirrors Synth Strike's protocol pattern.
export const MODIFIERS: ModifierDef[] = [
  // --- Ball ---
  {
    id: 'piercing',
    name: 'Piercing',
    description: 'Ball passes through bricks instead of bouncing off.',
    category: 'ball',
    repeatable: false,
    apply: (r) => {
      r.state.mods.piercing = true;
    },
  },
  {
    id: 'splitting',
    name: 'Splitting',
    description: '+20% chance to spawn a temporary clone on a brick break.',
    category: 'ball',
    repeatable: true,
    apply: (r) => {
      r.state.mods.splitChance = Math.min(1, r.state.mods.splitChance + 0.2);
    },
  },
  {
    id: 'homing',
    name: 'Homing',
    description: 'Ball curves slightly toward the nearest brick.',
    category: 'ball',
    repeatable: true,
    apply: (r) => {
      r.state.mods.homing += 0.6;
    },
  },
  {
    id: 'explosive',
    name: 'Explosive',
    description: 'Brick breaks deal a small splash of damage nearby.',
    category: 'ball',
    repeatable: false,
    apply: (r) => {
      r.state.mods.explosive = true;
    },
  },
  {
    id: 'heavy',
    name: 'Heavy',
    description: 'Slower ball, but shatters reinforced bricks in fewer hits.',
    category: 'ball',
    repeatable: false,
    apply: (r) => {
      r.state.mods.heavy = true;
      r.state.mods.ballSpeedMul *= 0.85;
    },
  },
  {
    id: 'chain',
    name: 'Chain',
    description: 'Destroying a brick zaps a random nearby brick.',
    category: 'ball',
    repeatable: false,
    apply: (r) => {
      r.state.mods.chain = true;
    },
  },

  // --- Paddle ---
  {
    id: 'wider',
    name: 'Wider Base',
    description: '+25% paddle width.',
    category: 'paddle',
    repeatable: true,
    apply: (r) => {
      r.state.paddle.baseWidth *= 1.25;
    },
  },
  {
    id: 'magnetic',
    name: 'Magnetic',
    description: 'Ball sticks to the paddle; re-launch with the launch key.',
    category: 'paddle',
    repeatable: false,
    apply: (r) => {
      r.state.mods.magnetic = true;
    },
  },
  {
    id: 'curved',
    name: 'Curved Surface',
    description: 'Edge hits become extreme (85° + aggressive curve). Build-defining.',
    category: 'paddle',
    repeatable: false,
    apply: (r) => {
      r.state.bounce.maxAngle = 85 * DEG2RAD;
      r.state.bounce.curve = 'easeOutQuintic';
    },
  },
  {
    id: 'fasterVertical',
    name: 'Quick Lift',
    description: '+40% paddle vertical movement speed.',
    category: 'paddle',
    repeatable: true,
    apply: (r) => {
      r.state.mods.verticalSpeedMul += 0.4;
    },
  },
  {
    id: 'reflectShield',
    name: 'Reflect Shield',
    description: 'Survive one ball lost past the bottom line each stage.',
    category: 'paddle',
    repeatable: false,
    apply: (r) => {
      r.state.mods.reflectShield = true;
    },
  },

  // --- Run ---
  {
    id: 'bonusDraft',
    name: 'Wider Choices',
    description: 'See 4 options instead of 3 in future drafts.',
    category: 'run',
    repeatable: false,
    apply: (r) => {
      r.state.mods.draftOptions = 4;
    },
  },
  {
    id: 'reroll',
    name: 'Reroll Charge',
    description: '+1 reroll charge for drafts.',
    category: 'run',
    repeatable: true,
    apply: (r) => {
      r.state.rerollCharges += 1;
    },
  },
  {
    id: 'scoreScaling',
    name: 'Score Surge',
    description: '+50% score from all sources.',
    category: 'run',
    repeatable: true,
    apply: (r) => {
      r.state.mods.scoreMul += 0.5;
    },
  },
  {
    id: 'extraBall',
    name: 'Extra Ball',
    description: '+1 ball at the start of every stage.',
    category: 'run',
    repeatable: true,
    apply: (r) => {
      r.state.mods.extraStartBalls += 1;
    },
  },

  // --- Curses (downside now, compensated with reroll charges) ---
  {
    id: 'curseFastBall',
    name: 'Curse: Velocity',
    description: 'Ball is 20% faster — but take 2 reroll charges.',
    category: 'curse',
    repeatable: false,
    apply: (r) => {
      r.state.mods.ballSpeedMul *= 1.2;
      r.state.rerollCharges += 2;
    },
  },
  {
    id: 'curseReinforced',
    name: 'Curse: Fortify',
    description: 'More reinforced bricks — but +1 reroll charge and +50% score.',
    category: 'curse',
    repeatable: false,
    apply: (r) => {
      r.state.mods.reinforcedBias += 0.3;
      r.state.rerollCharges += 1;
      r.state.mods.scoreMul += 0.5;
    },
  },
];

export function modifierById(id: string): ModifierDef | undefined {
  return MODIFIERS.find((m) => m.id === id);
}
