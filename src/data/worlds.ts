import type { BrickType } from '../entities/Brick.ts';

export interface BrickWeight {
  type: BrickType;
  weight: number;
}

// Atmosphere colors for the animated background + playfield accents. Brick
// colors stay type-based (BrickView); the palette is the world's mood.
export interface WorldPalette {
  bg: number; // base fill / fog
  grid: number; // perspective grid lines
  horizon: number; // glow band at the horizon
  sun: number; // the sun/moon disc
  accent: number; // playfield border + HUD accents
}

export interface World {
  id: number;
  name: string;
  // Weighted pool the seeded fill draws from. Each world introduces new brick
  // types per DESIGN §9 (cumulative), Core stays boss-only.
  brickPool: BrickWeight[];
  reinforcedHp: readonly [number, number];
  palette: WorldPalette;
}

export const WORLD_1: World = {
  id: 1,
  name: 'Grid Dawn',
  brickPool: [
    { type: 'standard', weight: 80 },
    { type: 'reinforced', weight: 20 },
  ],
  reinforcedHp: [2, 2],
  palette: { bg: 0x0a0820, grid: 0x00e5ff, horizon: 0xff2d6f, sun: 0xff5fa2, accent: 0x00e5ff },
};

export const WORLD_2: World = {
  id: 2,
  name: 'Vector Reef',
  brickPool: [
    { type: 'standard', weight: 64 },
    { type: 'reinforced', weight: 18 },
    { type: 'prism', weight: 18 },
  ],
  reinforcedHp: [2, 3],
  palette: { bg: 0x0d0a2a, grid: 0x16d6c0, horizon: 0xff4fa6, sun: 0xb14fff, accent: 0x16e0c8 },
};

export const WORLD_3: World = {
  id: 3,
  name: 'Chrome Highway',
  brickPool: [
    { type: 'standard', weight: 54 },
    { type: 'reinforced', weight: 16 },
    { type: 'prism', weight: 10 },
    { type: 'mirror', weight: 10 },
    { type: 'phase', weight: 10 },
  ],
  reinforcedHp: [2, 4],
  palette: { bg: 0x0a0506, grid: 0xff7a1a, horizon: 0xff2d2d, sun: 0xff6a00, accent: 0xff7a1a },
};

export const WORLD_4: World = {
  id: 4,
  name: 'Cathedral',
  brickPool: [
    { type: 'standard', weight: 46 },
    { type: 'reinforced', weight: 16 },
    { type: 'prism', weight: 8 },
    { type: 'mirror', weight: 8 },
    { type: 'phase', weight: 8 },
    { type: 'magnet', weight: 14 },
  ],
  reinforcedHp: [3, 4],
  palette: { bg: 0x12091f, grid: 0xb98cff, horizon: 0xffd24a, sun: 0xfff2cc, accent: 0xffd24a },
};

export const WORLDS: World[] = [WORLD_1, WORLD_2, WORLD_3, WORLD_4];

export function worldByIndex(index: number): World {
  return WORLDS[(index - 1) % WORLDS.length];
}
