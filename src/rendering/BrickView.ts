import { Container, Graphics } from 'pixi.js';
import type { Brick, BrickType } from '../entities/Brick.ts';

// Fill + stroke colors per brick type. Phase 1 only spawns 'standard', but the
// full palette is here so Phase 2 variants render correctly with no extra work.
const COLORS: Record<BrickType, { fill: number; stroke: number }> = {
  standard: { fill: 0x6b2bd6, stroke: 0xc89bff },
  reinforced: { fill: 0x2b6bd6, stroke: 0x9bc8ff },
  prism: { fill: 0x16b8a6, stroke: 0x8ffff0 },
  magnet: { fill: 0xd6a02b, stroke: 0xffe19b },
  phase: { fill: 0x444466, stroke: 0xaaaacc },
  mirror: { fill: 0xb0b6c8, stroke: 0xffffff },
  core: { fill: 0xd62b6b, stroke: 0xff9bc0 },
};

export class BrickView {
  private gfx = new Graphics();

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(bricks: Brick[]): void {
    const g = this.gfx;
    g.clear();
    for (const brick of bricks) {
      if (brick.destroyed) continue;
      const c = COLORS[brick.type];
      // Reinforced bricks dim as they take damage (color shift per hit, §6).
      const wear = brick.maxHp > 1 ? brick.hp / brick.maxHp : 1;
      const alpha = 0.55 + 0.45 * wear;
      g.rect(brick.x, brick.y, brick.width, brick.height).fill({ color: c.fill, alpha });
      g.rect(brick.x, brick.y, brick.width, brick.height).stroke({ color: c.stroke, width: 2 });
    }
  }
}
