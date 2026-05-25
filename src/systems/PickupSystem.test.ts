import { describe, it, expect } from 'vitest';
import { PickupSystem } from './PickupSystem.ts';
import { createInitialState, type GameState } from '../state/GameState.ts';
import { createBall } from '../entities/Ball.ts';
import { createPickup } from '../entities/Pickup.ts';
import { ParticleSystem } from './ParticleSystem.ts';
import { Rng } from '../core/Rng.ts';
import type { BrickType } from '../entities/Brick.ts';

function withBreaks(count: number): GameState {
  const s = createInitialState(1);
  // Paddle parked off-screen so nothing is caught during the drop-roll test.
  s.paddle.x = -5000;
  const breaks = [];
  for (let i = 0; i < count; i++) {
    breaks.push({ x: i * 10, y: 100, type: 'standard' as BrickType });
  }
  s.frame.brickBreaks = breaks;
  return s;
}

describe('PickupSystem drop rolls', () => {
  const sys = new PickupSystem(new ParticleSystem());

  it('produces identical drops for the same seed', () => {
    const a = withBreaks(60);
    const b = withBreaks(60);
    sys.update(1 / 240, a, new Rng(777));
    sys.update(1 / 240, b, new Rng(777));

    expect(a.pickups.map((p) => p.type)).toEqual(b.pickups.map((p) => p.type));
    expect(a.pickups.length).toBeGreaterThan(0); // some drops actually happened
  });

  it('produces different drops for different seeds', () => {
    const a = withBreaks(60);
    const b = withBreaks(60);
    sys.update(1 / 240, a, new Rng(1));
    sys.update(1 / 240, b, new Rng(2));
    expect(a.pickups.map((p) => p.type)).not.toEqual(b.pickups.map((p) => p.type));
  });
});

describe('PickupSystem effects', () => {
  const sys = new PickupSystem(new ParticleSystem());

  it('widens the paddle when a wide pickup is caught, then reverts', () => {
    const s = createInitialState(1);
    const base = s.paddle.baseWidth;
    s.pickups.push(createPickup(s.paddle.x, s.paddle.y, 'wide'));

    sys.update(1 / 240, s, new Rng(1));
    expect(s.effects.wide.active).toBe(true);
    expect(s.paddle.width).toBeCloseTo(base * 1.5, 3);

    s.effects.wide.timer = 0.0001;
    sys.update(1 / 240, s, new Rng(1));
    expect(s.effects.wide.active).toBe(false);
    expect(s.paddle.width).toBeCloseTo(base, 3);
  });

  it('slows the ball when a slow pickup is caught, then restores speed', () => {
    const s = createInitialState(1);
    const ball = createBall(600);
    ball.launched = true;
    ball.vx = 0;
    ball.vy = -600;
    s.balls.push(ball);
    s.pickups.push(createPickup(s.paddle.x, s.paddle.y, 'slow'));

    sys.update(1 / 240, s, new Rng(1));
    expect(ball.speed).toBeCloseTo(600 * 0.7, 3);
    expect(Math.hypot(ball.vx, ball.vy)).toBeCloseTo(420, 3);

    s.effects.slow.timer = 0.0001;
    sys.update(1 / 240, s, new Rng(1));
    expect(ball.speed).toBeCloseTo(600, 3);
  });

  it('multiball spawns two extra balls', () => {
    const s = createInitialState(1);
    s.balls.push(createBall(600));
    s.pickups.push(createPickup(s.paddle.x, s.paddle.y, 'multiball'));

    sys.update(1 / 240, s, new Rng(1));
    expect(s.balls.length).toBe(3);
  });
});
