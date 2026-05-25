import { describe, it, expect } from 'vitest';
import { BallSystem, type BallWorld } from './BallSystem.ts';
import { createBall } from '../entities/Ball.ts';
import { createBrick } from '../entities/Brick.ts';
import { createPaddle } from '../entities/Paddle.ts';
import { DEFAULT_BOUNCE_CONFIG } from '../data/bounceConfig.ts';
import { createDefaultMods } from '../state/GameMods.ts';
import { Rng } from '../core/Rng.ts';

function world(partial: Partial<BallWorld> = {}): BallWorld {
  return {
    paddle: createPaddle(),
    balls: [],
    bricks: [],
    bounce: DEFAULT_BOUNCE_CONFIG,
    mods: createDefaultMods(),
    frame: { brickBreaks: [], paddleHit: false },
    shieldAvailable: false,
    ...partial,
  };
}

const rng = () => new Rng(1);

describe('BallSystem', () => {
  const sys = new BallSystem();

  it('does not tunnel through a brick even at extreme speed', () => {
    // One un-substepped step (83px) would jump the ball clear past the 40px
    // brick. Sub-stepping must catch and reflect it.
    const brick = createBrick(100, 100, 100, 40, 'standard', 1);
    const ball = createBall(20000);
    ball.launched = true;
    ball.x = 150;
    ball.y = 160; // below the brick, racing upward
    ball.vx = 0;
    ball.vy = -20000;

    const w = world({ balls: [ball], bricks: [brick], paddle: { ...createPaddle(), x: 1700 } });
    sys.update(1 / 240, w, rng());

    expect(brick.destroyed).toBe(true); // it was hit, not skipped
    expect(ball.destroyed).toBe(false);
    expect(ball.vy).toBeGreaterThan(0); // reflected downward
    expect(ball.y).toBeGreaterThan(100); // never ended up above the brick top
    expect(w.frame.brickBreaks).toHaveLength(1);
  });

  it('reflects off a side wall without losing speed', () => {
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 22; // already against the left wall
    ball.y = 500;
    ball.vx = -600;
    ball.vy = 0;

    const w = world({ balls: [ball], paddle: { ...createPaddle(), y: 2000 } });
    sys.update(1 / 240, w, rng());

    expect(ball.vx).toBeGreaterThan(0); // bounced back to the right
    expect(Math.hypot(ball.vx, ball.vy)).toBeCloseTo(600, 3);
  });

  it('destroys and prunes a ball that falls past the paddle line', () => {
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 960;
    ball.y = 2000; // well below the lowest paddle reach
    ball.vx = 0;
    ball.vy = 600;

    const w = world({ balls: [ball] });
    sys.update(1 / 240, w, rng());

    expect(w.balls.length).toBe(0);
  });

  it('keeps an unlaunched ball glued to the paddle top', () => {
    const ball = createBall(600); // launched defaults to false
    const paddle = createPaddle();
    const w = world({ balls: [ball], paddle });
    sys.update(1 / 240, w, rng());

    expect(ball.x).toBeCloseTo(paddle.x, 5);
    expect(ball.y).toBeCloseTo(paddle.y - paddle.height / 2 - ball.radius, 5);
  });

  it('splits the ball into a temporary clone when a prism brick breaks', () => {
    const brick = createBrick(100, 100, 100, 40, 'prism', 1);
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 150;
    ball.y = 148;
    ball.vx = 0;
    ball.vy = -600;

    const w = world({ balls: [ball], bricks: [brick], paddle: { ...createPaddle(), x: 1700 } });
    sys.update(1 / 240, w, rng());

    expect(brick.destroyed).toBe(true);
    expect(w.balls.length).toBe(2); // original + clone
    expect(w.balls.some((b) => b.temporary)).toBe(true);
  });

  it('expires a temporary ball when its lifetime runs out', () => {
    const ball = createBall(600);
    ball.launched = true;
    ball.temporary = true;
    ball.lifetime = 0.001;
    ball.x = 960;
    ball.y = 300;
    ball.vy = -600;

    const w = world({ balls: [ball] });
    sys.update(1 / 240, w, rng());

    expect(w.balls.length).toBe(0);
  });

  it('passes through an intangible phase brick', () => {
    const brick = createBrick(100, 100, 100, 40, 'phase', 1);
    brick.intangible = true;
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 150;
    ball.y = 148;
    ball.vx = 0;
    ball.vy = -600;

    const w = world({ balls: [ball], bricks: [brick], paddle: { ...createPaddle(), x: 1700 } });
    sys.update(1 / 240, w, rng());

    expect(brick.destroyed).toBe(false);
    expect(w.frame.brickBreaks).toHaveLength(0);
  });

  it('piercing destroys a brick without deflecting the ball', () => {
    const brick = createBrick(100, 100, 100, 40, 'standard', 1);
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 150;
    ball.y = 148;
    ball.vx = 0;
    ball.vy = -600;

    const w = world({ balls: [ball], bricks: [brick], paddle: { ...createPaddle(), x: 1700 } });
    w.mods.piercing = true;
    sys.update(1 / 240, w, rng());

    expect(brick.destroyed).toBe(true);
    expect(ball.vy).toBeLessThan(0); // still travelling upward, not reflected
  });

  it('explosive damages neighboring bricks on a break', () => {
    const target = createBrick(100, 100, 100, 40, 'standard', 1);
    const neighbor = createBrick(210, 100, 100, 40, 'standard', 1); // within radius
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 150;
    ball.y = 148;
    ball.vx = 0;
    ball.vy = -600;

    const w = world({
      balls: [ball],
      bricks: [target, neighbor],
      paddle: { ...createPaddle(), x: 1700 },
    });
    w.mods.explosive = true;
    sys.update(1 / 240, w, rng());

    expect(target.destroyed).toBe(true);
    expect(neighbor.destroyed).toBe(true);
  });

  it('reflect shield saves one ball, then is spent', () => {
    const ball = createBall(600);
    ball.launched = true;
    ball.x = 960;
    ball.y = 2000;
    ball.vx = 0;
    ball.vy = 600;

    const w = world({ balls: [ball], shieldAvailable: true });
    sys.update(1 / 240, w, rng());

    expect(w.balls.length).toBe(1); // saved
    expect(ball.vy).toBeLessThan(0); // bounced back up
    expect(w.shieldAvailable).toBe(false); // consumed
  });

  it('magnetic paddle catches the ball instead of bouncing it', () => {
    const paddle = createPaddle();
    const ball = createBall(600);
    ball.launched = true;
    ball.x = paddle.x;
    ball.y = paddle.y - paddle.height / 2 - 600 / 240; // just above, descending into paddle
    ball.vx = 0;
    ball.vy = 600;

    const w = world({ balls: [ball], paddle });
    w.mods.magnetic = true;
    sys.update(1 / 240, w, rng());

    expect(ball.launched).toBe(false);
    expect(ball.stuck).toBe(true);
  });
});
