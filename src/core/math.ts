// Tiny pure math helpers shared across systems. Kept separate so they're
// trivially unit-testable and free of any engine/state dependencies.

export const DEG2RAD = Math.PI / 180;
export const RAD2DEG = 180 / Math.PI;

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function length(x: number, y: number): number {
  return Math.sqrt(x * x + y * y);
}
