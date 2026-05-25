import { DESIGN_WIDTH, PADDLE_BAND_MAX_Y } from '../core/constants.ts';

// Plain data. The paddle is positioned by its center. `width` is the live width
// (wide/shrink pickups + modifiers mutate it); `baseWidth` is the resting width
// to return to.
export interface Paddle {
  x: number; // center x
  y: number; // center y
  width: number;
  height: number;
  baseWidth: number;
}

export const PADDLE_DEFAULT_WIDTH = 150;
export const PADDLE_HEIGHT = 18;

export function createPaddle(): Paddle {
  return {
    x: DESIGN_WIDTH / 2,
    // Start at the bottom of the band; the player pulls up to intercept early.
    y: PADDLE_BAND_MAX_Y,
    width: PADDLE_DEFAULT_WIDTH,
    height: PADDLE_HEIGHT,
    baseWidth: PADDLE_DEFAULT_WIDTH,
  };
}

export function paddleTop(p: Paddle): number {
  return p.y - p.height / 2;
}

// The lowest screen Y the paddle's bottom can reach. A ball that falls past
// this is unrecoverable and dies (DESIGN §4).
export const PADDLE_LOWEST_BOTTOM = PADDLE_BAND_MAX_Y + PADDLE_HEIGHT / 2;
