// Screen-shake tiers (DESIGN §14: low for standard hits, heavier for boss
// transitions). Shake is cosmetic; callers only need the two fields below.
export type ShakeTier = 'light' | 'medium' | 'heavy';

interface Shakeable {
  shakeTimer: number;
  shakeIntensity: number;
}

const TIERS: Record<ShakeTier, { timer: number; intensity: number }> = {
  light: { timer: 0.09, intensity: 4 }, // standard brick break
  medium: { timer: 0.14, intensity: 8 }, // pickup catch / elite
  heavy: { timer: 0.4, intensity: 18 }, // reserved for boss phase transitions
};

// Kicks the screen shake to at least the given tier (never shortens an
// in-progress stronger shake).
export function addShake(target: Shakeable, tier: ShakeTier): void {
  const t = TIERS[tier];
  target.shakeTimer = Math.max(target.shakeTimer, t.timer);
  target.shakeIntensity = Math.max(target.shakeIntensity, t.intensity);
}
