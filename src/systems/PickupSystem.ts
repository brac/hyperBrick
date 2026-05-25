import type { GameState } from '../state/GameState.ts';
import { type PickupType, createPickup } from '../entities/Pickup.ts';
import { circleVsAabb } from './collision.ts';
import { spawnBallFrom } from './spawnBall.ts';
import { ParticleSystem } from './ParticleSystem.ts';
import { addShake } from '../core/shake.ts';
import type { Rng } from '../core/Rng.ts';
import { DESIGN_HEIGHT } from '../core/constants.ts';

// Chance a destroyed brick drops a pickup. The weights bias toward helpful
// drops; Shrink is the lone "avoid catching it" negative (DESIGN §6).
const DROP_CHANCE = 0.22;

// Color of the burst shown when a pickup is caught (matches PickupView chips).
const CATCH_COLOR: Record<PickupType, number> = {
  multiball: 0x00e5ff,
  slow: 0x4aa3ff,
  wide: 0x49ff8e,
  shrink: 0xff4d4d,
  score: 0xffd23f,
  heal: 0xff6fb5,
};
const DROP_WEIGHTS: ReadonlyArray<readonly [PickupType, number]> = [
  ['multiball', 14],
  ['slow', 16],
  ['wide', 16],
  ['score', 22],
  ['heal', 8],
  ['shrink', 14],
];

const SLOW_FACTOR = 0.7; // -30% ball speed
const WIDE_FACTOR = 1.5; // +50% paddle width
const SHRINK_FACTOR = 0.7; // -30% paddle width

const SLOW_DURATION = 8;
const WIDE_DURATION = 10;
const SHRINK_DURATION = 8;

const SCORE_PICKUP_BONUS = 2000;

// Owns everything about temporary pickups: rolling drops from broken bricks
// (seeded for determinism), the falling/catching motion, and the timed effects
// they apply. Persistent build modifiers are a separate layer (Phase 3).
export class PickupSystem {
  private particles: ParticleSystem;

  constructor(particles: ParticleSystem) {
    this.particles = particles;
  }

  update(dt: number, state: GameState, rng: Rng): void {
    this.rollDrops(state, rng);
    this.moveAndCatch(dt, state, rng);
    this.tickEffects(dt, state);
    this.applyEffects(state);
  }

  private rollDrops(state: GameState, rng: Rng): void {
    for (const brk of state.frame.brickBreaks) {
      if (!rng.chance(DROP_CHANCE)) continue;
      state.pickups.push(createPickup(brk.x, brk.y, this.weightedType(rng)));
    }
  }

  private weightedType(rng: Rng): PickupType {
    let total = 0;
    for (const [, w] of DROP_WEIGHTS) total += w;
    let roll = rng.range(0, total);
    for (const [type, w] of DROP_WEIGHTS) {
      roll -= w;
      if (roll < 0) return type;
    }
    return DROP_WEIGHTS[0][0];
  }

  private moveAndCatch(dt: number, state: GameState, rng: Rng): void {
    const paddle = state.paddle;
    const box = {
      minX: paddle.x - paddle.width / 2,
      minY: paddle.y - paddle.height / 2,
      maxX: paddle.x + paddle.width / 2,
      maxY: paddle.y + paddle.height / 2,
    };

    for (const pickup of state.pickups) {
      pickup.y += pickup.vy * dt;

      // Catch test: treat the pickup as a small circle vs the paddle box.
      const r = Math.max(pickup.width, pickup.height) / 2;
      if (circleVsAabb(pickup.x, pickup.y, r, box)) {
        this.applyPickup(pickup.type, state, rng);
        // Make the catch unmistakable: a colored burst + a kick.
        this.particles.spawnExplosion(state.particles, pickup.x, pickup.y, 20, CATCH_COLOR[pickup.type]);
        addShake(state, 'medium');
        pickup.destroyed = true;
      } else if (pickup.y - pickup.height > DESIGN_HEIGHT) {
        pickup.destroyed = true; // fell off the bottom, uncaught
      }
    }

    let w = 0;
    for (let i = 0; i < state.pickups.length; i++) {
      if (!state.pickups[i].destroyed) state.pickups[w++] = state.pickups[i];
    }
    state.pickups.length = w;
  }

  private applyPickup(type: PickupType, state: GameState, rng: Rng): void {
    switch (type) {
      case 'multiball':
        this.spawnExtraBalls(state, rng, 2);
        break;
      case 'heal':
        if (state.balls.length <= 1) this.spawnExtraBalls(state, rng, 1);
        break;
      case 'score':
        state.score += Math.round(SCORE_PICKUP_BONUS * state.mods.scoreMul);
        break;
      case 'slow':
        this.refresh(state.effects.slow, SLOW_DURATION);
        break;
      case 'wide':
        this.refresh(state.effects.wide, WIDE_DURATION);
        break;
      case 'shrink':
        this.refresh(state.effects.shrink, SHRINK_DURATION);
        break;
    }
  }

  private spawnExtraBalls(state: GameState, rng: Rng, count: number): void {
    const source = state.balls[0];
    if (!source) return;
    for (let i = 0; i < count; i++) {
      spawnBallFrom(state.balls, source, rng, { angleSpread: 0.7 });
    }
  }

  private refresh(flag: { active: boolean; timer: number }, duration: number): void {
    flag.active = true;
    flag.timer = duration;
  }

  private tickEffects(dt: number, state: GameState): void {
    for (const flag of [state.effects.slow, state.effects.wide, state.effects.shrink]) {
      if (!flag.active) continue;
      flag.timer -= dt;
      if (flag.timer <= 0) flag.active = false;
    }
  }

  // Idempotent: derive paddle width and ball speed from base values + currently
  // active effects every step. Re-derivation means refreshing or stacking
  // pickups can never compound or drift.
  private applyEffects(state: GameState): void {
    const { wide, shrink, slow } = state.effects;
    state.paddle.width =
      state.paddle.baseWidth * (wide.active ? WIDE_FACTOR : 1) * (shrink.active ? SHRINK_FACTOR : 1);

    const speedScale = slow.active ? SLOW_FACTOR : 1;
    for (const ball of state.balls) {
      const target = ball.baseSpeed * speedScale;
      if (ball.speed === target) continue;
      ball.speed = target;
      const m = Math.hypot(ball.vx, ball.vy);
      if (m > 1e-6) {
        ball.vx = (ball.vx / m) * target;
        ball.vy = (ball.vy / m) * target;
      }
    }
  }
}
