import { type Ball, createBall, MAX_BALLS } from '../entities/Ball.ts';
import type { Rng } from '../core/Rng.ts';

interface SpawnOptions {
  temporary?: boolean;
  lifetime?: number;
  angleSpread?: number; // max radians to rotate the inherited direction
}

// Spawns a new ball from a source ball, used by both prism splits and the
// multiball/heal pickups. Direction is the source's heading rotated by a seeded
// angle so clones fan out deterministically; speed is inherited. Respects
// MAX_BALLS and returns null if the cap is reached.
export function spawnBallFrom(
  balls: Ball[],
  source: Ball,
  rng: Rng,
  options: SpawnOptions = {},
): Ball | null {
  if (balls.length >= MAX_BALLS) return null;

  // Inherit the source's resting speed (not its possibly-slowed current speed),
  // then match its live speed so the PickupSystem keeps it consistent.
  const ball = createBall(source.baseSpeed);
  ball.speed = source.speed;
  ball.x = source.x;
  ball.y = source.y;
  ball.launched = true;
  ball.temporary = options.temporary ?? false;
  ball.lifetime = options.lifetime ?? 0;

  // Base direction = source heading, or straight up if the source is at rest.
  let dx = source.vx;
  let dy = source.vy;
  const mag = Math.hypot(dx, dy);
  if (mag < 1e-3) {
    dx = 0;
    dy = -1;
  } else {
    dx /= mag;
    dy /= mag;
  }

  const spread = options.angleSpread ?? 0.5;
  const angle = rng.range(-spread, spread);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  ball.vx = (dx * cos - dy * sin) * ball.speed;
  ball.vy = (dx * sin + dy * cos) * ball.speed;

  balls.push(ball);
  return ball;
}
