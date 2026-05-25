import type { GameState } from '../state/GameState.ts';
import type { BrickType } from '../entities/Brick.ts';

const BASE_POINTS: Record<BrickType, number> = {
  standard: 100,
  reinforced: 150,
  prism: 120,
  magnet: 120,
  phase: 130,
  mirror: 120,
  core: 500,
};

// Multiplier grows by this per brick broken in a no-paddle-touch chain, up to
// the cap (DESIGN §12). A paddle touch resets it back to 1.
const MULTIPLIER_STEP = 0.25;
const MULTIPLIER_MAX = 25;

// Turns this step's frame events into score. The multiplier rewards clearing
// bricks without letting the ball return to the paddle: it climbs per break and
// snaps back to 1 the moment the paddle is touched.
export class ScoreSystem {
  update(state: GameState): void {
    if (state.frame.paddleHit) {
      state.multiplier = 1;
    }

    for (const brk of state.frame.brickBreaks) {
      state.score += Math.round(BASE_POINTS[brk.type] * state.multiplier * state.mods.scoreMul);
      state.multiplier = Math.min(MULTIPLIER_MAX, state.multiplier + MULTIPLIER_STEP);
    }
  }
}
