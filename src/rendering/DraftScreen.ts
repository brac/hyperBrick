import { Container, Graphics, Text, type TextStyleOptions } from 'pixi.js';
import { DESIGN_WIDTH, DESIGN_HEIGHT } from '../core/constants.ts';
import type { GameState } from '../state/GameState.ts';
import type { ModifierCategory, ModifierDef } from '../data/modifiers.ts';
import { neonTitle } from './textStyles.ts';

const NEON: Partial<TextStyleOptions> = { fontFamily: 'monospace', fill: 0x9bf6ff };

// Category accent colors. Curses are red; the build-defining Curved Surface is
// telegraphed via its category styling (paddle) plus its description.
const CATEGORY_COLOR: Record<ModifierCategory, number> = {
  ball: 0xff6fb5,
  paddle: 0x49ff8e,
  run: 0xffd23f,
  curse: 0xff4d4d,
};

const CARD_W = 400;
const CARD_H = 460;
const CARD_GAP = 40;

// The between-stage modifier draft. Rendered in the HUD layer; shown only while
// phase === 'Draft'. Pick with 1-4 or by clicking a card; reroll with E.
export class DraftScreen {
  private root = new Container();
  private dim = new Graphics();
  private title: Text;
  private footer: Text;
  private rerollBtn: Text;
  private cards = new Container();
  private onPick: (index: number) => void;
  private onReroll: () => void;
  private lastKey = '';

  constructor(layer: Container, onPick: (index: number) => void, onReroll: () => void) {
    this.onPick = onPick;
    this.onReroll = onReroll;

    this.dim.rect(0, 0, DESIGN_WIDTH, DESIGN_HEIGHT).fill({ color: 0x05030f, alpha: 0.82 });

    this.title = new Text({
      text: 'DRAFT — CHOOSE A MODIFIER',
      style: neonTitle(52, 0xffffff, 0xff6fb5),
    });
    this.title.anchor.set(0.5);
    this.title.x = DESIGN_WIDTH / 2;
    this.title.y = DESIGN_HEIGHT * 0.16;

    this.footer = new Text({ text: '', style: { ...NEON, fontSize: 28, letterSpacing: 1 } });
    this.footer.anchor.set(0.5);
    this.footer.x = DESIGN_WIDTH / 2;
    this.footer.y = DESIGN_HEIGHT * 0.85;

    this.rerollBtn = new Text({
      text: '',
      style: { ...NEON, fontSize: 30, fontWeight: 'bold', fill: 0xffd23f, letterSpacing: 2 },
    });
    this.rerollBtn.anchor.set(0.5);
    this.rerollBtn.x = DESIGN_WIDTH / 2;
    this.rerollBtn.y = DESIGN_HEIGHT * 0.9;
    this.rerollBtn.eventMode = 'static';
    this.rerollBtn.cursor = 'pointer';
    this.rerollBtn.on('pointertap', () => this.onReroll());

    this.root.addChild(this.dim, this.title, this.cards, this.footer, this.rerollBtn);
    this.root.visible = false;
    layer.addChild(this.root);
  }

  update(state: GameState): void {
    if (state.phase !== 'Draft') {
      this.root.visible = false;
      return;
    }
    this.root.visible = true;

    // Rebuild cards only when the offered set or reroll count changes.
    const key = state.draftOptions.map((m) => m.id).join(',') + `|${state.rerollCharges}`;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.buildCards(state.draftOptions);
    }
    this.footer.text = `press 1-${state.draftOptions.length} to pick  ·  or click a card`;
    this.rerollBtn.visible = state.rerollCharges > 0;
    this.rerollBtn.text = `↻ REROLL  (${state.rerollCharges})  ·  E`;
  }

  private buildCards(options: ModifierDef[]): void {
    this.cards.removeChildren();
    const count = options.length;
    const totalW = count * CARD_W + (count - 1) * CARD_GAP;
    const startX = (DESIGN_WIDTH - totalW) / 2;
    const y = DESIGN_HEIGHT / 2 - CARD_H / 2;

    options.forEach((mod, i) => {
      const x = startX + i * (CARD_W + CARD_GAP);
      this.cards.addChild(this.makeCard(mod, i, x, y));
    });
  }

  private makeCard(mod: ModifierDef, index: number, x: number, y: number): Container {
    const accent = CATEGORY_COLOR[mod.category];
    const card = new Container();
    card.x = x;
    card.y = y;
    card.eventMode = 'static';
    card.cursor = 'pointer';
    card.on('pointertap', () => this.onPick(index));

    const bg = new Graphics();
    bg.roundRect(0, 0, CARD_W, CARD_H, 16).fill({ color: 0x0a0820, alpha: 0.95 });
    bg.roundRect(0, 0, CARD_W, CARD_H, 16).stroke({ color: accent, width: 3 });
    bg.rect(0, 0, CARD_W, 10).fill(accent); // accent strip
    card.addChild(bg);

    const num = new Text({
      text: String(index + 1),
      style: { ...NEON, fontSize: 40, fontWeight: 'bold', fill: accent },
    });
    num.x = 24;
    num.y = 28;
    card.addChild(num);

    const cat = new Text({
      text: mod.category.toUpperCase(),
      style: { ...NEON, fontSize: 22, fill: accent, letterSpacing: 3 },
    });
    cat.anchor.set(1, 0);
    cat.x = CARD_W - 24;
    cat.y = 36;
    card.addChild(cat);

    const name = new Text({
      text: mod.name,
      style: { ...NEON, fontSize: 38, fontWeight: 'bold', fill: 0xffffff, wordWrap: true, wordWrapWidth: CARD_W - 48 },
    });
    name.x = 24;
    name.y = 110;
    card.addChild(name);

    const desc = new Text({
      text: mod.description,
      style: { ...NEON, fontSize: 26, fill: 0xbfe9f2, wordWrap: true, wordWrapWidth: CARD_W - 48, lineHeight: 34 },
    });
    desc.x = 24;
    desc.y = 210;
    card.addChild(desc);

    return card;
  }
}
