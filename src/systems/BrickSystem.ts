import type { GameState } from '../state/GameState.ts';

// How long a Phase brick stays solid, then ghosted, before flipping back.
const TANGIBLE_TIME = 2.2;
const INTANGIBLE_TIME = 1.4;

// Advances time-based brick behavior. For now that's only Phase bricks toggling
// between tangible and intangible (DESIGN §6 "periodically intangible").
export class BrickSystem {
  update(dt: number, state: GameState): void {
    for (const brick of state.bricks) {
      if (brick.destroyed || brick.type !== 'phase') continue;
      brick.phaseTimer -= dt;
      if (brick.phaseTimer <= 0) {
        brick.intangible = !brick.intangible;
        brick.phaseTimer = brick.intangible ? INTANGIBLE_TIME : TANGIBLE_TIME;
      }
    }
  }
}
