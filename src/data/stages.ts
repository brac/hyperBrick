import type { Run, GameState } from '../state/GameState.ts';
import type { GameMods } from '../state/GameMods.ts';
import { type Brick, type BrickType, createBrick } from '../entities/Brick.ts';
import { type Ball, createBall, BASE_BALL_SPEED } from '../entities/Ball.ts';
import { paddleTop } from '../entities/Paddle.ts';
import type { Rng } from '../core/Rng.ts';
import { DESIGN_WIDTH, DESIGN_HEIGHT } from '../core/constants.ts';
import { type World, worldByIndex, WORLDS } from './worlds.ts';
import { type Layout, LAYOUT_COLS, STANDARD_LAYOUTS, ELITE_LAYOUT } from './layouts.ts';

// 4 standard stages + 1 elite per world (boss is Phase 6).
export const STAGES_PER_WORLD = 5;

const SIDE_MARGIN = 40;
const GAP_X = 12;
const GAP_Y = 10;
const BRICK_HEIGHT = 38;
// Bricks start high and stay compact so there's a generous reaction buffer
// between the lowest brick and the paddle band.
const TOP_OFFSET = DESIGN_HEIGHT * 0.06;

export function isEliteStage(stage: number): boolean {
  return stage % STAGES_PER_WORLD === 0;
}

// The run ends after clearing the final world's elite (Phase 6 inserts the boss
// here instead).
export function isRunComplete(world: number, stage: number): boolean {
  return world >= WORLDS.length && stage >= STAGES_PER_WORLD;
}

// Move to the next stage, rolling over into the next world after the elite.
export function advanceStage(state: { world: number; stage: number }): void {
  if (state.stage >= STAGES_PER_WORLD) {
    state.world += 1;
    state.stage = 1;
  } else {
    state.stage += 1;
  }
}

// Builds the current stage from its layout + a seeded brick-type fill, spawns
// the starting balls, and resets per-stage state. Deterministic given the run
// seed + stage index.
export function loadStage(run: Run): void {
  const { state, rng } = run;
  const world = worldByIndex(state.world);
  const elite = isEliteStage(state.stage);
  const layout = elite ? ELITE_LAYOUT : STANDARD_LAYOUTS[(state.stage - 1) % STANDARD_LAYOUTS.length];

  state.bricks = generateBricks(layout, world, state.mods, rng);
  state.balls = spawnStageBalls(state);
  state.pickups = [];
  state.particles = [];
  state.multiplier = 1;
  resetEffects(state);
  state.shieldAvailable = state.mods.reflectShield;
  state.phase = 'Playing';
}

function generateBricks(layout: Layout, world: World, mods: GameMods, rng: Rng): Brick[] {
  const totalGapX = (LAYOUT_COLS - 1) * GAP_X;
  const usableWidth = DESIGN_WIDTH - SIDE_MARGIN * 2;
  const brickWidth = (usableWidth - totalGapX) / LAYOUT_COLS;

  const bricks: Brick[] = [];
  for (let row = 0; row < layout.length; row++) {
    const cells = layout[row];
    const y = TOP_OFFSET + row * (BRICK_HEIGHT + GAP_Y);
    for (let col = 0; col < LAYOUT_COLS; col++) {
      if (cells[col] !== '#') continue;
      const x = SIDE_MARGIN + col * (brickWidth + GAP_X);
      const type = pickType(world, mods.reinforcedBias, rng);
      const hp = type === 'reinforced' ? rng.intRange(world.reinforcedHp[0], world.reinforcedHp[1]) : 1;
      const brick = createBrick(x, y, brickWidth, BRICK_HEIGHT, type, hp);
      if (brick.type === 'phase') brick.phaseTimer = 1.2 + (col % 3) * 0.7;
      bricks.push(brick);
    }
  }
  return bricks;
}

function pickType(world: World, reinforcedBias: number, rng: Rng): BrickType {
  let total = 0;
  const weights = world.brickPool.map((p) => {
    const w = p.type === 'reinforced' ? p.weight * (1 + reinforcedBias) : p.weight;
    total += w;
    return w;
  });
  let roll = rng.range(0, total);
  for (let i = 0; i < world.brickPool.length; i++) {
    roll -= weights[i];
    if (roll < 0) return world.brickPool[i].type;
  }
  return world.brickPool[0].type;
}

// Ball speed is constant across stages — difficulty comes from brick mix and
// density, not from a creeping speed-up. Only run modifiers (curses, Heavy)
// scale it.
function stageBallSpeed(mods: GameMods): number {
  return BASE_BALL_SPEED * mods.ballSpeedMul;
}

function spawnStageBalls(state: GameState): Ball[] {
  const count = 1 + state.mods.extraStartBalls;
  const speed = stageBallSpeed(state.mods);
  const balls: Ball[] = [];
  for (let i = 0; i < count; i++) {
    const ball = createBall(speed);
    // Fan multiple starting balls across the paddle via their launch offset.
    ball.stuckOffset = count === 1 ? 0 : -0.6 + 1.2 * (i / (count - 1));
    ball.x = state.paddle.x + ball.stuckOffset * (state.paddle.width / 2);
    ball.y = paddleTop(state.paddle) - ball.radius;
    balls.push(ball);
  }
  return balls;
}

function resetEffects(state: GameState): void {
  for (const flag of [state.effects.slow, state.effects.wide, state.effects.shrink]) {
    flag.active = false;
    flag.timer = 0;
  }
}
