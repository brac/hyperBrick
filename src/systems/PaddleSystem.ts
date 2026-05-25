import type { Paddle } from '../entities/Paddle.ts';
import type { InputState } from '../core/Input.ts';
import { clamp } from '../core/math.ts';
import {
  DESIGN_WIDTH,
  WALL_THICKNESS,
  PADDLE_BAND_MIN_Y,
  PADDLE_BAND_MAX_Y,
} from '../core/constants.ts';

// Horizontal speed must comfortably out-pace the ball so the player can chase
// it; vertical is slower since the band is only for tactical repositioning.
const HORIZONTAL_SPEED = 1500; // design px/s
const VERTICAL_SPEED = 760; // design px/s

export class PaddleSystem {
  update(
    dt: number,
    paddle: Paddle,
    input: InputState,
    horizontalSpeedMul: number,
    verticalSpeedMul: number,
  ): void {
    paddle.x += input.moveX * HORIZONTAL_SPEED * horizontalSpeedMul * dt;
    paddle.y += input.moveY * VERTICAL_SPEED * verticalSpeedMul * dt;

    const halfW = paddle.width / 2;
    paddle.x = clamp(paddle.x, WALL_THICKNESS + halfW, DESIGN_WIDTH - WALL_THICKNESS - halfW);
    paddle.y = clamp(paddle.y, PADDLE_BAND_MIN_Y, PADDLE_BAND_MAX_Y);
  }
}
