// A temporary power-up that falls from a destroyed brick toward the paddle. The
// player catches it with the paddle (DESIGN §6). Positioned by center.
export type PickupType = 'multiball' | 'slow' | 'wide' | 'shrink' | 'score' | 'heal';

export interface Pickup {
  id: number;
  x: number;
  y: number;
  vy: number; // falls downward
  width: number;
  height: number;
  type: PickupType;
  destroyed: boolean;
}

export const PICKUP_SIZE = 34;
export const PICKUP_FALL_SPEED = 320; // design px/s

let nextPickupId = 1;

export function createPickup(x: number, y: number, type: PickupType): Pickup {
  return {
    id: nextPickupId++,
    x,
    y,
    vy: PICKUP_FALL_SPEED,
    width: PICKUP_SIZE,
    height: PICKUP_SIZE,
    type,
    destroyed: false,
  };
}
