// Lightweight explosion debris. Pure data, pushed/pruned by the ParticleSystem;
// no factory needed. Rendered as fading circles.
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // seconds remaining
  maxLife: number; // for alpha fade
  color: number;
  radius: number;
}

// Hard cap so a screen-filling chain of breaks can't unbound the array.
export const MAX_PARTICLES = 1200;
