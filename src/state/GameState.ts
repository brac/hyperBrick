import { Rng } from '../core/Rng.ts';
import { type Paddle, createPaddle } from '../entities/Paddle.ts';
import type { Ball } from '../entities/Ball.ts';
import type { Brick, BrickType } from '../entities/Brick.ts';
import type { Pickup } from '../entities/Pickup.ts';
import type { Particle } from '../entities/Particle.ts';
import { type BounceConfig, DEFAULT_BOUNCE_CONFIG } from '../data/bounceConfig.ts';
import { type GameMods, createDefaultMods } from './GameMods.ts';
import type { ModifierDef } from '../data/modifiers.ts';

// Coarse run/UI phase. Grows as later phases add the boss + summary.
// - ClassSelect: choosing a paddle class before the run begins
// - Playing: a stage is in progress
// - Draft: between stages, choosing a modifier
// - StageClear/GameOver/RunComplete: terminal-ish banners
export type GamePhase =
  | 'ClassSelect'
  | 'Playing'
  | 'Draft'
  | 'StageClear'
  | 'GameOver'
  | 'RunComplete';

// A brick destruction recorded this step, consumed by Score/Pickup/Particle
// systems. Decouples "what broke" from "what reacts to it".
export interface BrickBreak {
  x: number;
  y: number;
  type: BrickType;
}

// Transient per-step events produced by the BallSystem and consumed by other
// systems within the same step. Reset at the top of each step.
export interface FrameEvents {
  brickBreaks: BrickBreak[];
  paddleHit: boolean;
}

// A timed pickup effect. `active` gates apply/revert transitions so refreshing
// the timer doesn't double-apply.
export interface TimedFlag {
  active: boolean;
  timer: number;
}

export interface ActiveEffects {
  slow: TimedFlag;
  wide: TimedFlag;
  shrink: TimedFlag;
}

// The single mutable game-state snapshot. Systems read and mutate it in place
// each fixed step (game-loop convention — the one sanctioned exception to the
// immutability rule).
export interface GameState {
  phase: GamePhase;
  seed: number;
  time: number;
  score: number;
  multiplier: number; // builds per brick broken without a paddle touch (§12)

  paddle: Paddle;
  balls: Ball[];
  bricks: Brick[];
  pickups: Pickup[];
  particles: Particle[];

  effects: ActiveEffects;

  // Run / roguelike progression.
  mods: GameMods;
  world: number; // 1-based world index
  stage: number; // 1-based stage index within the run
  rerollCharges: number;
  ownedModifierIds: string[]; // drafted so far (gates non-repeatable offers)
  draftOptions: ModifierDef[]; // current draft choices (when phase === 'Draft')
  shieldAvailable: boolean; // reflect-shield save still unused this stage

  // Live, tunable bounce parameters (DESIGN §19). Mutated by the debug overlay.
  bounce: BounceConfig;

  // Cosmetic screen shake (decays in real time; never affects logic).
  shakeTimer: number;
  shakeIntensity: number;

  frame: FrameEvents;
}

function timedFlag(): TimedFlag {
  return { active: false, timer: 0 };
}

export function createInitialState(seed: number): GameState {
  return {
    phase: 'ClassSelect',
    seed,
    time: 0,
    score: 0,
    multiplier: 1,
    paddle: createPaddle(),
    balls: [],
    bricks: [],
    pickups: [],
    particles: [],
    effects: { slow: timedFlag(), wide: timedFlag(), shrink: timedFlag() },
    mods: createDefaultMods(),
    world: 1,
    stage: 1,
    rerollCharges: 0,
    ownedModifierIds: [],
    draftOptions: [],
    shieldAvailable: false,
    bounce: { ...DEFAULT_BOUNCE_CONFIG },
    shakeTimer: 0,
    shakeIntensity: 0,
    frame: { brickBreaks: [], paddleHit: false },
  };
}

// Clears the per-step event buffer. Called at the top of each logic step.
export function resetFrameEvents(state: GameState): void {
  state.frame.brickBreaks.length = 0;
  state.frame.paddleHit = false;
}

// Bundles the per-run state with the run's RNG. The RNG is part of run identity:
// reconstructing { state, rng } from a seed reproduces the run exactly.
export interface Run {
  state: GameState;
  rng: Rng;
}

export function createRun(seed: number): Run {
  return {
    state: createInitialState(seed),
    rng: new Rng(seed),
  };
}
