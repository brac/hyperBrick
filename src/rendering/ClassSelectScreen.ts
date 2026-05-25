import { Container, Graphics, Text, type TextStyleOptions } from 'pixi.js';
import { DESIGN_WIDTH, DESIGN_HEIGHT } from '../core/constants.ts';
import type { GameState } from '../state/GameState.ts';
import { CLASSES } from '../data/classes.ts';
import { neonTitle } from './textStyles.ts';

const NEON: Partial<TextStyleOptions> = { fontFamily: 'monospace', fill: 0x9bf6ff };
const ACCENT = 0x00e5ff;

const CARD_W = 340;
const CARD_H = 440;
const CARD_GAP = 22;

// Run-start screen: pick one of the paddle classes (1-5 or click). The cards are
// static (the class list never changes mid-run), so they're built once.
export class ClassSelectScreen {
  private root = new Container();

  constructor(layer: Container, onPick: (index: number) => void) {
    const dim = new Graphics();
    dim.rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill({ color: 0x05030f, alpha: 0.85 });
    this.root.addChild(dim);

    const title = new Text({
      text: 'CHOOSE YOUR PADDLE',
      style: { ...neonTitle(56, 0xffffff, ACCENT), letterSpacing: 5 },
    });
    title.anchor.set(0.5);
    title.x = DESIGN_WIDTH / 2;
    title.y = DESIGN_HEIGHT * 0.16;
    this.root.addChild(title);

    const totalW = CLASSES.length * CARD_W + (CLASSES.length - 1) * CARD_GAP;
    const startX = (DESIGN_WIDTH - totalW) / 2;
    const y = DESIGN_HEIGHT / 2 - CARD_H / 2;
    CLASSES.forEach((_, i) => {
      this.root.addChild(this.makeCard(i, startX + i * (CARD_W + CARD_GAP), y, onPick));
    });

    const footer = new Text({
      text: 'press 1-5 to choose  ·  or click a card',
      style: { ...NEON, fontSize: 28, letterSpacing: 1 },
    });
    footer.anchor.set(0.5);
    footer.x = DESIGN_WIDTH / 2;
    footer.y = DESIGN_HEIGHT * 0.86;
    this.root.addChild(footer);

    this.root.visible = false;
    layer.addChild(this.root);
  }

  update(state: GameState): void {
    this.root.visible = state.phase === 'ClassSelect';
  }

  private makeCard(index: number, x: number, y: number, onPick: (i: number) => void): Container {
    const cls = CLASSES[index];
    const card = new Container();
    card.x = x;
    card.y = y;
    card.eventMode = 'static';
    card.cursor = 'pointer';
    card.on('pointertap', () => onPick(index));

    const bg = new Graphics();
    bg.roundRect(0, 0, CARD_W, CARD_H, 16).fill({ color: 0x0a0820, alpha: 0.95 });
    bg.roundRect(0, 0, CARD_W, CARD_H, 16).stroke({ color: ACCENT, width: 3 });
    bg.rect(0, 0, CARD_W, 10).fill(ACCENT);
    card.addChild(bg);

    const num = new Text({
      text: String(index + 1),
      style: { ...NEON, fontSize: 40, fontWeight: 'bold', fill: ACCENT },
    });
    num.x = 22;
    num.y = 28;
    card.addChild(num);

    const name = new Text({
      text: cls.name,
      style: { ...NEON, fontSize: 36, fontWeight: 'bold', fill: 0xffffff, wordWrap: true, wordWrapWidth: CARD_W - 44 },
    });
    name.x = 22;
    name.y = 100;
    card.addChild(name);

    const desc = new Text({
      text: cls.description,
      style: { ...NEON, fontSize: 25, fill: 0xbfe9f2, wordWrap: true, wordWrapWidth: CARD_W - 44, lineHeight: 33 },
    });
    desc.x = 22;
    desc.y = 190;
    card.addChild(desc);

    return card;
  }
}
