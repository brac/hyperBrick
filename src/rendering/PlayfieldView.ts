import { Container, Graphics } from 'pixi.js';
import { DESIGN_WIDTH, DESIGN_HEIGHT, WALL_THICKNESS, PADDLE_BAND_TOP } from '../core/constants.ts';
import type { World } from '../data/worlds.ts';

// The play-field frame: reflecting walls, neon border, paddle-band guide, and
// the death line. Drawn over the animated background, so it stays light (no
// opaque backdrop). Border + walls take the world accent and redraw on change.
export class PlayfieldView {
  private gfx = new Graphics();
  private lastWorldId = -1;

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(world: World): void {
    if (world.id === this.lastWorldId) return;
    this.lastWorldId = world.id;
    this.draw(world.palette.accent);
  }

  private draw(accent: number): void {
    const g = this.gfx;
    const w = DESIGN_WIDTH;
    const h = DESIGN_HEIGHT;
    g.clear();

    // Reflecting walls: left, right, top (subtle, tinted toward the accent).
    g.rect(0, 0, w, WALL_THICKNESS).fill({ color: accent, alpha: 0.35 });
    g.rect(0, 0, WALL_THICKNESS, h).fill({ color: accent, alpha: 0.35 });
    g.rect(w - WALL_THICKNESS, 0, WALL_THICKNESS, h).fill({ color: accent, alpha: 0.35 });

    // Neon edge stroke around the playable rect.
    g.rect(0, 0, w, h).stroke({ color: accent, width: 2, alpha: 0.55 });

    // Paddle-band guide line (top of the bottom 25%).
    const bandY = h * PADDLE_BAND_TOP;
    g.moveTo(WALL_THICKNESS, bandY)
      .lineTo(w - WALL_THICKNESS, bandY)
      .stroke({ color: accent, width: 1, alpha: 0.12 });

    // Death line at the bottom edge.
    g.moveTo(0, h - 1)
      .lineTo(w, h - 1)
      .stroke({ color: 0xff2d6f, width: 4, alpha: 0.8 });
  }
}
