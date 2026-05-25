// Plain data. Positioned by top-left (matches grid authoring + AABB math).
// Phase 1 only spawns 'standard'; the type/hp fields are here so Phase 2 brick
// variants slot in without reshaping the entity.
export type BrickType =
  | 'standard'
  | 'reinforced'
  | 'prism'
  | 'magnet'
  | 'phase'
  | 'mirror'
  | 'core';

export interface Brick {
  id: number;
  x: number; // top-left x
  y: number; // top-left y
  width: number;
  height: number;
  type: BrickType;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  // Phase bricks only: when intangible the ball passes through. `phaseTimer`
  // counts down to the next tangibility flip (BrickSystem drives it).
  intangible: boolean;
  phaseTimer: number;
}

let nextBrickId = 1;

export function createBrick(
  x: number,
  y: number,
  width: number,
  height: number,
  type: BrickType = 'standard',
  hp = 1,
): Brick {
  return {
    id: nextBrickId++,
    x,
    y,
    width,
    height,
    type,
    hp,
    maxHp: hp,
    destroyed: false,
    intangible: false,
    phaseTimer: 0,
  };
}
