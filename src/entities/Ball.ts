// Plain data. Positioned by center. `speed` is the target velocity magnitude —
// direction lives in (vx, vy), and the bounce/reflection code keeps |(vx,vy)|
// equal to `speed` (speed only changes via progression/modifiers, never as a
// side effect of a bounce — DESIGN §19).
export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  speed: number; // current magnitude; = baseSpeed * active speed effects
  baseSpeed: number; // resting magnitude before pickups/effects scale it
  radius: number;
  launched: boolean; // false = resting on the paddle awaiting launch
  destroyed: boolean;
  // Prism clones are temporary: when `temporary`, `lifetime` counts down (s) and
  // the ball is destroyed when it reaches zero (DESIGN §6).
  temporary: boolean;
  lifetime: number;
  // `stuck` marks a ball magnetically held mid-stage (re-launch uses the exact
  // stored offset, no jitter). `stuckOffset` is the normalized paddle offset a
  // resting ball sits at and launches from (lets multi-start balls fan out).
  stuck: boolean;
  stuckOffset: number;
}

export const BALL_RADIUS = 11;
export const BASE_BALL_SPEED = 620; // design px/s

// Upper bound on simultaneous balls (DESIGN open question #2). Caps the chaos
// from Splitting/Prism/Multi-ball stacking so performance stays predictable.
export const MAX_BALLS = 64;

// Lifetime of a temporary prism clone, in seconds.
export const PRISM_CLONE_LIFETIME = 6;

let nextBallId = 1;

export function createBall(speed = BASE_BALL_SPEED): Ball {
  return {
    id: nextBallId++,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    speed,
    baseSpeed: speed,
    radius: BALL_RADIUS,
    launched: false,
    destroyed: false,
    temporary: false,
    lifetime: 0,
    stuck: false,
    stuckOffset: 0,
  };
}
