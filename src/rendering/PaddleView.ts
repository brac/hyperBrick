import { Container, Graphics } from 'pixi.js';
import type { Paddle } from '../entities/Paddle.ts';

// Neon capsule paddle. Cleared and redrawn each frame (cheap; one shape).
export class PaddleView {
  private gfx = new Graphics();

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(paddle: Paddle): void {
    const g = this.gfx;
    g.clear();
    const x = paddle.x - paddle.width / 2;
    const y = paddle.y - paddle.height / 2;
    const radius = paddle.height / 2;

    // Soft outer glow.
    g.roundRect(x - 4, y - 4, paddle.width + 8, paddle.height + 8, radius + 4).fill({
      color: 0x00e5ff,
      alpha: 0.15,
    });
    // Core body + bright stroke.
    g.roundRect(x, y, paddle.width, paddle.height, radius).fill({ color: 0x0aa6c4 });
    g.roundRect(x, y, paddle.width, paddle.height, radius).stroke({ color: 0x9bf6ff, width: 2 });
  }
}
