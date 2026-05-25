import { DEG2RAD } from '../core/math.ts';

// The paddle bounce model is the single most important system in the game
// (DESIGN §19), so every knob is data here — never a hardcoded constant inside
// the system. Playtesting tunes these; the debug overlay edits them live.

export type CurveType =
  | 'linear'
  | 'easeOutQuad'
  | 'easeOutCubic'
  | 'easeOutQuintic'
  | 'smoothstep';

export interface BounceConfig {
  // Maximum deflection from vertical, in radians, at a full-edge hit.
  maxAngle: number;
  // Shaping applied to the normalized contact offset before scaling by maxAngle.
  curve: CurveType;
  // Floor on the vertical velocity fraction after a bounce, so extreme edge
  // hits can't produce a near-horizontal ball that ping-pongs the side walls
  // forever (DESIGN §19 "Speed handling").
  minVertical: number;
}

export const DEFAULT_BOUNCE_CONFIG: BounceConfig = {
  // Capped well under horizontal so even a full-edge hit keeps a strong upward
  // component (the old 75° sent edge hits nearly sideways). The Curved Surface
  // modifier still opts into a more extreme 85°.
  maxAngle: 58 * DEG2RAD,
  curve: 'easeOutCubic',
  minVertical: 0.3,
};

// Maps a normalized offset in [-1, 1] through the selected shaping curve.
// Returns a value in [-1, 1]. Small offsets near center stay gentle; edge hits
// ramp toward 1 (the "forgiving center, precise edges" feel target, §19).
export function shapeOffset(offset: number, curve: CurveType): number {
  const s = Math.sign(offset);
  const a = Math.abs(offset);
  switch (curve) {
    case 'linear':
      return offset;
    case 'easeOutQuad':
      return s * (1 - (1 - a) ** 2);
    case 'easeOutCubic':
      return s * (1 - (1 - a) ** 3);
    case 'easeOutQuintic':
      return s * (1 - (1 - a) ** 5);
    case 'smoothstep':
      // DESIGN §19's comparison curve: gentle ends, aggressive middle.
      // Must use sign(offset)*a² form — squaring offset directly drops the sign.
      return Math.sign(offset) * a * a * (3 - 2 * a);
  }
}
