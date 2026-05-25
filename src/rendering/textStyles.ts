import type { TextStyleOptions } from 'pixi.js';

// Shared neon typography. The HUD/screens live above the post-processing, so
// their glow can't come from bloom — a zero-distance, blurred dropShadow gives
// each label a synthwave halo instead.
export const NEON_FONT = 'monospace';

export function neonTitle(size: number, fill = 0xffffff, glow = 0x00e5ff): Partial<TextStyleOptions> {
  return {
    fontFamily: NEON_FONT,
    fontWeight: 'bold',
    fontSize: size,
    fill,
    letterSpacing: 4,
    stroke: { color: glow, width: 2 },
    dropShadow: { color: glow, alpha: 0.9, blur: 14, angle: 0, distance: 0 },
  };
}

export function neonLabel(size: number, fill = 0x9bf6ff, glow = 0x00e5ff): Partial<TextStyleOptions> {
  return {
    fontFamily: NEON_FONT,
    fontSize: size,
    fill,
    letterSpacing: 2,
    dropShadow: { color: glow, alpha: 0.6, blur: 8, angle: 0, distance: 0 },
  };
}
