import { type Ball, PRISM_CLONE_LIFETIME } from '../entities/Ball.ts';
import type { Brick } from '../entities/Brick.ts';
import { type Paddle, paddleTop, PADDLE_LOWEST_BOTTOM } from '../entities/Paddle.ts';
import { circleVsAabb, reflect, type Aabb } from './collision.ts';
import { computeBounce } from './BounceSystem.ts';
import { spawnBallFrom } from './spawnBall.ts';
import type { BounceConfig } from '../data/bounceConfig.ts';
import type { FrameEvents } from '../state/GameState.ts';
import type { GameMods } from '../state/GameMods.ts';
import type { Rng } from '../core/Rng.ts';
import { clamp } from '../core/math.ts';
import { DESIGN_WIDTH, WALL_THICKNESS } from '../core/constants.ts';

// What the BallSystem needs from the wider game state. Declared structurally so
// the system stays easy to unit-test without a whole GameState.
export interface BallWorld {
  paddle: Paddle;
  balls: Ball[];
  bricks: Brick[];
  bounce: BounceConfig;
  mods: GameMods;
  frame: FrameEvents;
  shieldAvailable: boolean;
}

const MAGNET_RANGE = 300;
const MAGNET_STRENGTH = 1100;
const HOMING_STRENGTH = 900;
const CHAIN_RANGE = 320;

export class BallSystem {
  // Advances every ball one fixed step. Unlaunched/stuck balls ride the paddle;
  // launched balls move with sub-stepped continuous collision so high speeds
  // never tunnel (DESIGN §15). Modifiers (piercing/homing/explosive/chain/
  // magnetic/shield/...) are applied here off `world.mods`.
  update(dt: number, world: BallWorld, rng: Rng): void {
    for (const ball of world.balls) {
      if (ball.destroyed) continue;

      if (ball.temporary) {
        ball.lifetime -= dt;
        if (ball.lifetime <= 0) {
          ball.destroyed = true;
          continue;
        }
      }

      if (!ball.launched) {
        this.followPaddle(ball, world.paddle);
        continue;
      }

      this.applyMagnet(dt, ball, world.bricks);
      if (world.mods.homing > 0) this.applyHoming(dt, ball, world.bricks, world.mods.homing);
      this.moveBall(dt, ball, world, rng);
    }

    let w = 0;
    for (let i = 0; i < world.balls.length; i++) {
      if (!world.balls[i].destroyed) world.balls[w++] = world.balls[i];
    }
    world.balls.length = w;
  }

  private followPaddle(ball: Ball, paddle: Paddle): void {
    ball.x = paddle.x + ball.stuckOffset * (paddle.width / 2);
    ball.y = paddleTop(paddle) - ball.radius;
    ball.vx = 0;
    ball.vy = 0;
  }

  // Nearby Magnet bricks gently curve the ball toward them (steering only —
  // velocity is renormalized so speed is preserved, §19).
  private applyMagnet(dt: number, ball: Ball, bricks: Brick[]): void {
    let ax = 0;
    let ay = 0;
    for (const brick of bricks) {
      if (brick.destroyed || brick.type !== 'magnet') continue;
      const dx = brick.x + brick.width / 2 - ball.x;
      const dy = brick.y + brick.height / 2 - ball.y;
      const d = Math.hypot(dx, dy);
      if (d > MAGNET_RANGE || d < 1e-3) continue;
      const falloff = 1 - d / MAGNET_RANGE;
      ax += (dx / d) * falloff;
      ay += (dy / d) * falloff;
    }
    this.steer(ball, ax, ay, MAGNET_STRENGTH * dt);
  }

  // Homing modifier: curve toward the nearest brick.
  private applyHoming(dt: number, ball: Ball, bricks: Brick[], strength: number): void {
    let bx = 0;
    let by = 0;
    let best = Infinity;
    for (const brick of bricks) {
      if (brick.destroyed) continue;
      const cx = brick.x + brick.width / 2;
      const cy = brick.y + brick.height / 2;
      const d = Math.hypot(cx - ball.x, cy - ball.y);
      if (d < best) {
        best = d;
        bx = cx;
        by = cy;
      }
    }
    if (best === Infinity) return;
    this.steer(ball, bx - ball.x, by - ball.y, HOMING_STRENGTH * strength * dt);
  }

  // Adds a steering impulse along (dx,dy) then renormalizes to keep `speed`.
  private steer(ball: Ball, dx: number, dy: number, accel: number): void {
    if (dx === 0 && dy === 0) return;
    const len = Math.hypot(dx, dy);
    ball.vx += (dx / len) * accel;
    ball.vy += (dy / len) * accel;
    const m = Math.hypot(ball.vx, ball.vy);
    if (m > 1e-6) {
      ball.vx = (ball.vx / m) * ball.speed;
      ball.vy = (ball.vy / m) * ball.speed;
    }
  }

  private moveBall(dt: number, ball: Ball, world: BallWorld, rng: Rng): void {
    const moveDist = ball.speed * dt;
    const subSteps = Math.max(1, Math.ceil(moveDist / ball.radius));
    const subDt = dt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      this.resolveWalls(ball);
      this.resolveBricks(ball, world, rng);
      this.resolvePaddle(ball, world);

      if (this.checkDeath(ball, world)) return;
    }
  }

  private resolveWalls(ball: Ball): void {
    const r = ball.radius;
    const leftLimit = WALL_THICKNESS + r;
    const rightLimit = DESIGN_WIDTH - WALL_THICKNESS - r;
    const topLimit = WALL_THICKNESS + r;

    if (ball.x < leftLimit) {
      ball.x = leftLimit;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x > rightLimit) {
      ball.x = rightLimit;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y < topLimit) {
      ball.y = topLimit;
      ball.vy = Math.abs(ball.vy);
    }
  }

  private resolveBricks(ball: Ball, world: BallWorld, rng: Rng): void {
    for (const brick of world.bricks) {
      if (brick.destroyed || brick.intangible) continue;
      const box: Aabb = {
        minX: brick.x,
        minY: brick.y,
        maxX: brick.x + brick.width,
        maxY: brick.y + brick.height,
      };
      const hit = circleVsAabb(ball.x, ball.y, ball.radius, box);
      if (!hit) continue;

      // Piercing: blow through the brick without deflecting; keep checking the
      // rest of the path this sub-step so a line of bricks all break.
      if (world.mods.piercing) {
        brick.hp = 0;
        this.onDestroyed(brick, ball, world, rng, true);
        continue;
      }

      // Normal: push clear of the brick, then deflect (mirror = 90°).
      ball.x += hit.nx * hit.depth;
      ball.y += hit.ny * hit.depth;
      if (brick.type === 'mirror') {
        this.deflectMirror(ball, hit.nx, hit.ny);
      } else {
        const r = reflect(ball.vx, ball.vy, hit.nx, hit.ny);
        ball.vx = r.vx;
        ball.vy = r.vy;
      }

      this.damageBrick(brick, ball, world, rng, true);
      return; // one bounce-causing brick per sub-step
    }
  }

  // Mirror bricks send the ball off at a fixed right angle (§6); of the two 90°
  // rotations pick the one that travels away from the brick face.
  private deflectMirror(ball: Ball, nx: number, ny: number): void {
    const a = { vx: -ball.vy, vy: ball.vx };
    const b = { vx: ball.vy, vy: -ball.vx };
    const pick = a.vx * nx + a.vy * ny >= (b.vx * nx + b.vy * ny) ? a : b;
    ball.vx = pick.vx;
    ball.vy = pick.vy;
  }

  // Applies a hit. Heavy hits reinforced harder. `allowSecondary` gates
  // explosive/chain so those can't recursively re-trigger each other.
  private damageBrick(
    brick: Brick,
    ball: Ball,
    world: BallWorld,
    rng: Rng,
    allowSecondary: boolean,
  ): void {
    const dmg = world.mods.heavy && brick.type === 'reinforced' ? 2 : 1;
    brick.hp -= dmg;
    if (brick.hp > 0) return;
    this.onDestroyed(brick, ball, world, rng, allowSecondary);
  }

  private onDestroyed(
    brick: Brick,
    ball: Ball,
    world: BallWorld,
    rng: Rng,
    allowSecondary: boolean,
  ): void {
    if (brick.destroyed) return;
    brick.destroyed = true;
    const cx = brick.x + brick.width / 2;
    const cy = brick.y + brick.height / 2;
    world.frame.brickBreaks.push({ x: cx, y: cy, type: brick.type });

    // Prism always splits; Splitting gives any break a chance to split.
    if (brick.type === 'prism' || rng.chance(world.mods.splitChance)) {
      spawnBallFrom(world.balls, ball, rng, {
        temporary: true,
        lifetime: PRISM_CLONE_LIFETIME,
        angleSpread: 0.6,
      });
    }

    if (!allowSecondary) return;
    if (world.mods.explosive) this.explode(brick, cx, cy, ball, world, rng);
    if (world.mods.chain) this.chain(brick, cx, cy, ball, world, rng);
  }

  private explode(
    source: Brick,
    cx: number,
    cy: number,
    ball: Ball,
    world: BallWorld,
    rng: Rng,
  ): void {
    const radius = world.mods.explosiveRadius;
    for (const brick of world.bricks) {
      if (brick.destroyed || brick === source) continue;
      const d = Math.hypot(brick.x + brick.width / 2 - cx, brick.y + brick.height / 2 - cy);
      if (d <= radius) this.damageBrick(brick, ball, world, rng, false);
    }
  }

  private chain(
    source: Brick,
    cx: number,
    cy: number,
    ball: Ball,
    world: BallWorld,
    rng: Rng,
  ): void {
    const candidates = world.bricks.filter(
      (b) =>
        !b.destroyed &&
        b !== source &&
        Math.hypot(b.x + b.width / 2 - cx, b.y + b.height / 2 - cy) <= CHAIN_RANGE,
    );
    if (candidates.length === 0) return;
    this.damageBrick(rng.pick(candidates), ball, world, rng, false);
  }

  private resolvePaddle(ball: Ball, world: BallWorld): void {
    if (ball.vy <= 0) return;

    const paddle = world.paddle;
    const box: Aabb = {
      minX: paddle.x - paddle.width / 2,
      minY: paddle.y - paddle.height / 2,
      maxX: paddle.x + paddle.width / 2,
      maxY: paddle.y + paddle.height / 2,
    };
    const hit = circleVsAabb(ball.x, ball.y, ball.radius, box);
    if (!hit) return;

    const offset = clamp((ball.x - paddle.x) / (paddle.width / 2), -1, 1);
    ball.y = paddleTop(paddle) - ball.radius;
    world.frame.paddleHit = true;

    // Magnetic paddle catches the ball; it re-launches from the stored offset.
    if (world.mods.magnetic) {
      ball.launched = false;
      ball.stuck = true;
      ball.stuckOffset = offset;
      ball.vx = 0;
      ball.vy = 0;
      return;
    }

    const v = computeBounce(offset, ball.speed, world.bounce);
    ball.vx = v.vx;
    ball.vy = v.vy;
  }

  private checkDeath(ball: Ball, world: BallWorld): boolean {
    if (ball.y - ball.radius <= PADDLE_LOWEST_BOTTOM) return false;

    // Reflect shield saves one real ball per stage instead of letting it die.
    if (world.shieldAvailable && !ball.temporary) {
      world.shieldAvailable = false;
      ball.y = PADDLE_LOWEST_BOTTOM - ball.radius - 1;
      ball.vy = -Math.abs(ball.vy);
      return false;
    }

    ball.destroyed = true;
    return true;
  }
}
