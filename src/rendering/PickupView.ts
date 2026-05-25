import { Container, Graphics } from 'pixi.js';
import type { Pickup, PickupType } from '../entities/Pickup.ts';

// Color per pickup type. Shrink is red to read as "avoid me".
const COLOR: Record<PickupType, number> = {
  multiball: 0x00e5ff,
  slow: 0x4aa3ff,
  wide: 0x49ff8e,
  shrink: 0xff4d4d,
  score: 0xffd23f,
  heal: 0xff6fb5,
};

// Falling pickups: a glowing rounded chip per type with a simple white glyph so
// they read at a glance. Cleared and redrawn each frame.
export class PickupView {
  private gfx = new Graphics();

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(pickups: Pickup[]): void {
    const g = this.gfx;
    g.clear();
    for (const p of pickups) {
      if (p.destroyed) continue;
      const c = COLOR[p.type];
      const x = p.x - p.width / 2;
      const y = p.y - p.height / 2;

      g.roundRect(x - 3, y - 3, p.width + 6, p.height + 6, 9).fill({ color: c, alpha: 0.2 });
      g.roundRect(x, y, p.width, p.height, 7).fill({ color: c, alpha: 0.35 });
      g.roundRect(x, y, p.width, p.height, 7).stroke({ color: c, width: 2 });
      this.drawGlyph(g, p);
    }
  }

  private drawGlyph(g: Graphics, p: Pickup): void {
    const cx = p.x;
    const cy = p.y;
    const s = p.width * 0.28;
    const white = { color: 0xffffff, alpha: 0.95 } as const;

    switch (p.type) {
      case 'multiball':
        g.circle(cx - s * 0.5, cy, s * 0.5).fill(white);
        g.circle(cx + s * 0.5, cy, s * 0.5).fill(white);
        break;
      case 'heal':
        g.rect(cx - s, cy - s * 0.3, s * 2, s * 0.6).fill(white);
        g.rect(cx - s * 0.3, cy - s, s * 0.6, s * 2).fill(white);
        break;
      case 'wide':
        g.rect(cx - s * 1.1, cy - s * 0.25, s * 2.2, s * 0.5).fill(white);
        break;
      case 'shrink':
        g.rect(cx - s * 0.5, cy - s * 0.25, s, s * 0.5).fill(white);
        break;
      case 'slow':
        g.moveTo(cx - s, cy - s * 0.6)
          .lineTo(cx, cy + s * 0.7)
          .lineTo(cx + s, cy - s * 0.6)
          .fill(white);
        break;
      case 'score':
        g.moveTo(cx, cy - s)
          .lineTo(cx + s, cy)
          .lineTo(cx, cy + s)
          .lineTo(cx - s, cy)
          .fill(white);
        break;
    }
  }
}
