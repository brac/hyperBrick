import { Container, Text, type TextStyleOptions } from 'pixi.js';
import { DESIGN_WIDTH } from '../core/constants.ts';
import type { GameState } from '../state/GameState.ts';
import { worldByIndex } from '../data/worlds.ts';
import { STAGES_PER_WORLD } from '../data/stages.ts';

const NEON: Partial<TextStyleOptions> = {
  fontFamily: 'monospace',
  fill: 0x9bf6ff,
  letterSpacing: 2,
  // Subtle halo so HUD text reads as neon (it sits above the world bloom).
  dropShadow: { color: 0x00e5ff, alpha: 0.5, blur: 7, angle: 0, distance: 0 },
};

// Persistent stat readout: score + multiplier on the left, ball count and any
// active pickup effects on the right, world/stage centered.
export class HudView {
  private score: Text;
  private multiplier: Text;
  private balls: Text;
  private effects: Text;
  private progress: Text;

  constructor(layer: Container) {
    this.score = new Text({ text: '', style: { ...NEON, fontSize: 38, fontWeight: 'bold' } });
    this.score.x = 36;
    this.score.y = 26;

    this.multiplier = new Text({ text: '', style: { ...NEON, fontSize: 30, fill: 0xffd23f } });
    this.multiplier.x = 36;
    this.multiplier.y = 74;

    this.balls = new Text({ text: '', style: { ...NEON, fontSize: 30 } });
    this.balls.anchor.set(1, 0);
    this.balls.x = DESIGN_WIDTH - 36;
    this.balls.y = 28;

    this.effects = new Text({ text: '', style: { ...NEON, fontSize: 24, fill: 0x49ff8e } });
    this.effects.anchor.set(1, 0);
    this.effects.x = DESIGN_WIDTH - 36;
    this.effects.y = 66;

    this.progress = new Text({ text: '', style: { ...NEON, fontSize: 28, letterSpacing: 3 } });
    this.progress.anchor.set(0.5, 0);
    this.progress.x = DESIGN_WIDTH / 2;
    this.progress.y = 30;

    layer.addChild(this.score, this.multiplier, this.balls, this.effects, this.progress);
  }

  update(state: GameState): void {
    this.score.text = `SCORE  ${state.score.toLocaleString('en-US')}`;
    this.multiplier.text = `x${state.multiplier.toFixed(2)}`;
    this.balls.text = `BALLS  ${state.balls.length}`;

    const active: string[] = [];
    if (state.effects.slow.active) active.push('SLOW');
    if (state.effects.wide.active) active.push('WIDE');
    if (state.effects.shrink.active) active.push('SHRINK');
    this.effects.text = active.join('  ');

    const showProgress = state.phase !== 'ClassSelect';
    this.progress.visible = showProgress;
    if (showProgress) {
      const name = worldByIndex(state.world).name;
      this.progress.text = `${name}   W${state.world}-${state.stage}/${STAGES_PER_WORLD}`;
    }
  }
}
