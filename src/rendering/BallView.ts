import { Container, Graphics } from 'pixi.js';
import type { Ball } from '../entities/Ball.ts';

// Draws every live ball as a glowing orb. One Graphics, cleared per frame.
export class BallView {
  private gfx = new Graphics();

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(balls: Ball[]): void {
    const g = this.gfx;
    g.clear();
    for (const ball of balls) {
      if (ball.destroyed) continue;
      g.circle(ball.x, ball.y, ball.radius + 5).fill({ color: 0xff2d6f, alpha: 0.18 });
      g.circle(ball.x, ball.y, ball.radius).fill({ color: 0xffd1e0 });
      g.circle(ball.x, ball.y, ball.radius).stroke({ color: 0xff2d6f, width: 2 });
    }
  }
}
