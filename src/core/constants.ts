// Fixed internal coordinate space. All gameplay math is expressed in these
// "design pixels"; the Renderer scales + letterboxes this 16:9 space to fit the
// actual window. Keeping logic in a fixed resolution is part of determinism:
// the same seed plays identically regardless of the player's screen size.

export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;

// Play-field zoning (DESIGN §5). Fractions of DESIGN_HEIGHT.
export const WALL_THICKNESS = 10;
export const BRICK_ZONE_TOP = 0.08; // bricks start just below the top wall
export const BRICK_ZONE_BOTTOM = 0.55; // bricks occupy down to ~55%
export const PADDLE_BAND_TOP = 0.75; // paddle band is the bottom 25%
// Vertical travel limits for the paddle center within its band.
export const PADDLE_BAND_MIN_Y = DESIGN_HEIGHT * 0.76;
export const PADDLE_BAND_MAX_Y = DESIGN_HEIGHT * 0.94;

// Background clear color (also fills the letterbox bars).
export const BG_COLOR = 0x05030f;
