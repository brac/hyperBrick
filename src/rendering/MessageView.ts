import { Container, Text } from 'pixi.js';
import { DESIGN_WIDTH, DESIGN_HEIGHT } from '../core/constants.ts';
import type { GameState } from '../state/GameState.ts';
import { neonTitle, neonLabel } from './textStyles.ts';

// The centered status banner (launch prompt / GAME OVER / STAGE CLEAR) plus a
// faint tuning-overlay hint. Stat readouts live in HudView.
export class MessageView {
  private center: Text;
  private hint: Text;

  constructor(layer: Container) {
    this.center = new Text({
      text: '',
      style: { ...neonTitle(72, 0xffffff, 0xff2d6f), align: 'center' },
    });
    this.center.anchor.set(0.5);
    this.center.x = DESIGN_WIDTH / 2;
    this.center.y = DESIGN_HEIGHT / 2;

    this.hint = new Text({
      text: '` toggles bounce tuning',
      style: { ...neonLabel(22, 0x556070, 0x223040), letterSpacing: 1 },
    });
    this.hint.x = 36;
    this.hint.y = DESIGN_HEIGHT - 44;

    layer.addChild(this.center, this.hint);
  }

  update(state: GameState): void {
    this.center.text = this.centerText(state);
    this.center.visible = this.center.text.length > 0;
  }

  private centerText(state: GameState): string {
    if (state.phase === 'GameOver') return 'GAME OVER\npress R to restart';
    if (state.phase === 'RunComplete') return 'RUN COMPLETE\npress R to restart';
    // ClassSelect/Draft are owned by their own screens.
    if (state.phase === 'ClassSelect' || state.phase === 'Draft' || state.phase === 'StageClear') {
      return '';
    }
    const waiting = state.balls.some((b) => !b.launched);
    return waiting ? 'press SPACE / A to launch' : '';
  }
}
