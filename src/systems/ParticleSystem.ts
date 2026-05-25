import type { GameState } from '../state/GameState.ts';
import type { Particle } from '../entities/Particle.ts';
import { MAX_PARTICLES } from '../entities/Particle.ts';
import type { BrickType } from '../entities/Brick.ts';
import { addShake } from '../core/shake.ts';

// Explosion color per brick type (matches the BrickView palette).
const BREAK_COLOR: Record<BrickType, number> = {
  standard: 0xc89bff,
  reinforced: 0x9bc8ff,
  prism: 0x8ffff0,
  magnet: 0xffe19b,
  phase: 0xaaaacc,
  mirror: 0xffffff,
  core: 0xff9bc0,
};

const GRAVITY = 520; // px/s^2 pulling debris down

// Spawns explosion debris for each brick broken this step and advances all live
// particles. Also drives the low-tier screen shake on a break. All randomness
// here is cosmetic (Math.random is fine — it never feeds gameplay).
export class ParticleSystem {
  update(dt: number, state: GameState): void {
    for (const brk of state.frame.brickBreaks) {
      this.spawnExplosion(state.particles, brk.x, brk.y, 18, BREAK_COLOR[brk.type]);
      addShake(state, 'light'); // heavier tiers reserved for boss transitions
    }
    this.advance(dt, state.particles);
  }

  spawnExplosion(particles: Particle[], x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 360;
      const life = 0.3 + Math.random() * 0.55;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        color,
        radius: 1.5 + Math.random() * 3,
      });
    }
  }

  private advance(dt: number, particles: Particle[]): void {
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += GRAVITY * dt;
      p.life -= dt;
    }
    // Compact out dead particles in place.
    let w = 0;
    for (let i = 0; i < particles.length; i++) {
      if (particles[i].life > 0) particles[w++] = particles[i];
    }
    particles.length = w;
  }
}
