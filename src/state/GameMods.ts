// The persistent build layer. Drafted modifiers mutate these values; the
// gameplay systems read them each step. This is the snowballing-build state that
// separates a Piercing+Chain+Explosive run from a Heavy+Magnetic+Curved one.
export interface GameMods {
  // Ball
  piercing: boolean; // ball passes through bricks instead of bouncing
  splitChance: number; // 0..1 chance to spawn a temp clone on a brick break
  homing: number; // 0 = off; steering strength toward nearest brick
  explosive: boolean; // AoE damage on brick break
  explosiveRadius: number;
  heavy: boolean; // breaks reinforced in fewer hits (and ball is slower)
  chain: boolean; // breaking a brick zaps a nearby brick

  // Paddle
  magnetic: boolean; // ball sticks on contact, re-launches via stored offset
  verticalSpeedMul: number; // paddle vertical movement multiplier
  horizontalSpeedMul: number; // paddle horizontal movement multiplier
  reflectShield: boolean; // survive one bottom-line crossing per stage
  fixedLaunch: boolean; // launch at the exact offset, no random jitter

  // Run
  draftOptions: number; // options shown per draft (base 3)
  scoreMul: number; // global score multiplier
  ballSpeedMul: number; // scales ball base speed (curses raise it)
  reinforcedBias: number; // extra probability that a filled cell is reinforced
  extraStartBalls: number; // additional balls spawned at each stage start
  freeRerollsPerDraft: number; // reroll charges granted at the start of each draft
}

export function createDefaultMods(): GameMods {
  return {
    piercing: false,
    splitChance: 0,
    homing: 0,
    explosive: false,
    explosiveRadius: 150,
    heavy: false,
    chain: false,
    magnetic: false,
    verticalSpeedMul: 1,
    horizontalSpeedMul: 1,
    reflectShield: false,
    fixedLaunch: false,
    draftOptions: 3,
    scoreMul: 1,
    ballSpeedMul: 1,
    reinforcedBias: 0,
    extraStartBalls: 0,
    freeRerollsPerDraft: 0,
  };
}
