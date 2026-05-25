// Hand-authored stage layouts. Each row is exactly LAYOUT_COLS characters:
// '#' = a brick cell, '.' = empty. Brick *types* are filled in by the seeded
// generator (data/stages.ts) from the world's pool — these only define shape
// (DESIGN §16: hand-authored layouts, randomized brick-type fill).
export const LAYOUT_COLS = 16;

export type Layout = readonly string[];

const FULL: Layout = [
  '################',
  '################',
  '################',
  '################',
  '################',
  '################',
];

const PYRAMID: Layout = [
  '.......##.......',
  '......####......',
  '.....######.....',
  '....########....',
  '...##########...',
  '..############..',
  '.##############.',
];

const COLUMNS: Layout = [
  '##..##..##..##..',
  '##..##..##..##..',
  '##..##..##..##..',
  '..##..##..##..##',
  '..##..##..##..##',
  '..##..##..##..##',
];

const CHECKER: Layout = [
  '#.#.#.#.#.#.#.#.',
  '.#.#.#.#.#.#.#.#',
  '#.#.#.#.#.#.#.#.',
  '.#.#.#.#.#.#.#.#',
  '#.#.#.#.#.#.#.#.',
  '.#.#.#.#.#.#.#.#',
  '#.#.#.#.#.#.#.#.',
];

// Denser, taller fortress for elite stages.
const FORTRESS: Layout = [
  '################',
  '#..............#',
  '#.############.#',
  '#.############.#',
  '#.############.#',
  '#..............#',
  '################',
  '################',
];

// Standard stages cycle through these; elites use the fortress.
export const STANDARD_LAYOUTS: Layout[] = [FULL, PYRAMID, COLUMNS, CHECKER];
export const ELITE_LAYOUT: Layout = FORTRESS;
