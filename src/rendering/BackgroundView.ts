import { Container, Graphics } from 'pixi.js';
import { DESIGN_WIDTH, DESIGN_HEIGHT } from '../core/constants.ts';
import type { World } from '../data/worlds.ts';

// Tron/Outrun atmosphere: a sun disc on the horizon and a perspective grid that
// scrolls toward the viewer (parallax). Colored per world palette. Purely
// cosmetic — driven by wall-clock time, never gameplay RNG.
const HORIZON_Y = DESIGN_HEIGHT * 0.6;
const SUN_RADIUS = 150;
const H_LINES = 18; // receding horizontal lines
const V_LINES = 30; // fanning vertical lines across the grid
const SCROLL_PER_SEC = 0.11; // grid sweeps toward the viewer
// Global dimmer for the decorative grid/sun so the background reads as
// atmosphere, not clutter. The base fill stays solid; only the elements fade.
const INTENSITY = 0.5;

export class BackgroundView {
  private gfx = new Graphics();
  private time = 0;

  constructor(layer: Container) {
    layer.addChild(this.gfx);
  }

  update(dt: number, world: World): void {
    this.time += dt;
    const g = this.gfx;
    const p = world.palette;
    const W = DESIGN_WIDTH;
    const H = DESIGN_HEIGHT;
    const hy = HORIZON_Y;

    g.clear();
    g.rect(0, 0, W, H).fill(p.bg);

    this.drawSun(g, W / 2, hy - 28, p.sun, p.bg);

    // Horizon glow band.
    g.rect(0, hy - 6, W, 12).fill({ color: p.horizon, alpha: 0.5 * INTENSITY });

    // The floor is one perspective trapezoid: it narrows to the vanishing point
    // at the horizon and widens past both screen edges at the bottom. Both the
    // vertical fan and the horizontal lines share these same left/right edges,
    // so the grid reads as a single coherent surface.
    const apexX = W / 2;
    const leftB = -W * 0.6; // bottom-left edge (overscans past the screen)
    const rightB = W + W * 0.6; // bottom-right edge

    // edgeAt: the trapezoid's left/right x at depth t (0 = horizon, 1 = bottom).
    const edgeAt = (edgeBottom: number, t: number) => apexX + (edgeBottom - apexX) * t;

    // Vertical lines: evenly spaced along the bottom, all converging to the apex.
    for (let i = 0; i <= V_LINES; i++) {
      const xb = leftB + ((rightB - leftB) * i) / V_LINES;
      g.moveTo(apexX, hy)
        .lineTo(xb, H)
        .stroke({ color: p.grid, width: 1.5, alpha: 0.16 * INTENSITY });
    }

    // Horizontal lines: born at the horizon and sweeping toward the viewer
    // (downward), recycling back. Each spans the trapezoid width at its depth, so
    // it lines up with the vertical fan. Perspective accelerates them inward.
    const scroll = (this.time * SCROLL_PER_SEC) % 1;
    for (let k = 0; k < H_LINES; k++) {
      const d = (k / H_LINES + scroll) % 1; // 0 at horizon -> 1 near the viewer
      if (d <= 0.001) continue;
      const t = d * d; // perspective compression near the horizon
      const y = hy + (H - hy) * t;
      g.moveTo(edgeAt(leftB, t), y)
        .lineTo(edgeAt(rightB, t), y)
        .stroke({ color: p.grid, width: 1 + 2.5 * d, alpha: (0.12 + 0.5 * d) * INTENSITY });
    }
  }

  private drawSun(g: Graphics, sx: number, sy: number, sun: number, bg: number): void {
    g.circle(sx, sy, SUN_RADIUS * 1.3).fill({ color: sun, alpha: 0.12 * INTENSITY });
    g.circle(sx, sy, SUN_RADIUS).fill({ color: sun, alpha: INTENSITY });
    // Outrun "slats": bg-colored bars across the lower half, thicker downward.
    for (let j = 0; j < 6; j++) {
      const barY = sy + SUN_RADIUS * 0.18 + j * (SUN_RADIUS * 0.14);
      const thickness = 4 + j * 3;
      g.rect(sx - SUN_RADIUS, barY, SUN_RADIUS * 2, thickness).fill(bg);
    }
  }
}
