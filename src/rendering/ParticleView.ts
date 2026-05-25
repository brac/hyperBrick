import { Container, Graphics } from 'pixi.js';
import type { Particle } from '../entities/Particle.ts';

// Draws every particle as a circle that fades with its remaining life. One
// Graphics, cleared per frame.
export class ParticleView {
  private gfx = new Graphics();

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(particles: Particle[]): void {
    const g = this.gfx;
    g.clear();
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      g.circle(p.x, p.y, p.radius).fill({ color: p.color, alpha });
    }
  }
}
