import { DEG2RAD, RAD2DEG } from '../core/math.ts';
import type { CurveType } from '../data/bounceConfig.ts';
import type { GameState } from '../state/GameState.ts';
import type { PostFx } from './PostFx.ts';

const CURVES: CurveType[] = ['linear', 'easeOutQuad', 'easeOutCubic', 'easeOutQuintic', 'smoothstep'];

// Dev-only DOM panel for live-tuning the bounce model. The doc budgets weeks of
// feel iteration on this single system (§19), so being able to tweak maxAngle,
// the shaping curve, the min-vertical clamp, and ball speed without a rebuild is
// worth the small amount of plumbing. Toggle with the backtick key.
export class DebugOverlay {
  private getState: () => GameState;
  private root: HTMLDivElement;
  private visible = false;

  private angle!: HTMLInputElement;
  private minVert!: HTMLInputElement;
  private curve!: HTMLSelectElement;
  private speed!: HTMLInputElement;

  constructor(getState: () => GameState, postFx?: PostFx, onJumpToBoss?: () => void) {
    this.getState = getState;
    this.root = document.createElement('div');
    Object.assign(this.root.style, {
      position: 'fixed',
      top: '16px',
      right: '16px',
      width: '260px',
      padding: '14px 16px',
      background: 'rgba(10,8,28,0.92)',
      border: '1px solid #00e5ff',
      borderRadius: '8px',
      color: '#9bf6ff',
      font: '13px monospace',
      zIndex: '10',
      display: 'none',
      userSelect: 'none',
    });

    const title = document.createElement('div');
    title.textContent = 'BOUNCE TUNING';
    Object.assign(title.style, { fontWeight: 'bold', marginBottom: '10px', letterSpacing: '2px' });
    this.root.appendChild(title);

    this.angle = this.addSlider('maxAngle', 30, 89, 1, (v, label) => {
      this.getState().bounce.maxAngle = v * DEG2RAD;
      label.textContent = `${v.toFixed(0)}°`;
    });
    this.minVert = this.addSlider('minVertical', 0, 0.5, 0.01, (v, label) => {
      this.getState().bounce.minVertical = v;
      label.textContent = v.toFixed(2);
    });
    this.speed = this.addSlider('ballSpeed', 200, 2000, 10, (v, label) => {
      // Set the resting speed; the PickupSystem syncs current speed + velocity.
      for (const b of this.getState().balls) b.baseSpeed = v;
      label.textContent = v.toFixed(0);
    });
    this.curve = this.addSelect('curve', CURVES, (v) => {
      this.getState().bounce.curve = v as CurveType;
    });

    if (postFx) {
      const fxTitle = document.createElement('div');
      fxTitle.textContent = 'POST FX';
      Object.assign(fxTitle.style, { fontWeight: 'bold', margin: '12px 0 8px', letterSpacing: '2px' });
      this.root.appendChild(fxTitle);
      this.addCheckbox('bloom', postFx.bloomOn, () => postFx.toggleBloom());
      this.addCheckbox('CRT / scanlines', postFx.crtOn, () => postFx.toggleCrt());
    }

    if (onJumpToBoss) {
      const dbgTitle = document.createElement('div');
      dbgTitle.textContent = 'DEBUG';
      Object.assign(dbgTitle.style, { fontWeight: 'bold', margin: '12px 0 8px', letterSpacing: '2px' });
      this.root.appendChild(dbgTitle);
      this.addButton('Jump to boss (W4)', onJumpToBoss);
    }

    document.body.appendChild(this.root);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Backquote') this.toggle();
    });
  }

  private toggle(): void {
    this.visible = !this.visible;
    this.root.style.display = this.visible ? 'block' : 'none';
    if (this.visible) this.sync();
  }

  // Pull current live values back into the controls (e.g. after a restart reset
  // the config to defaults).
  private sync(): void {
    const s = this.getState();
    this.angle.value = String(Math.round(s.bounce.maxAngle * RAD2DEG));
    this.angle.dispatchEvent(new Event('input'));
    this.minVert.value = s.bounce.minVertical.toFixed(2);
    this.minVert.dispatchEvent(new Event('input'));
    this.curve.value = s.bounce.curve;
    const speed = s.balls[0]?.baseSpeed ?? 620;
    this.speed.value = String(Math.round(speed));
    this.speed.dispatchEvent(new Event('input'));
  }

  private addSlider(
    name: string,
    min: number,
    max: number,
    step: number,
    onInput: (v: number, valueLabel: HTMLSpanElement) => void,
  ): HTMLInputElement {
    const row = document.createElement('div');
    row.style.marginBottom = '10px';

    const label = document.createElement('div');
    const value = document.createElement('span');
    value.style.float = 'right';
    label.textContent = name;
    label.appendChild(value);
    row.appendChild(label);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.style.width = '100%';
    input.addEventListener('input', () => onInput(parseFloat(input.value), value));
    row.appendChild(input);

    this.root.appendChild(row);
    return input;
  }

  private addSelect(
    name: string,
    options: string[],
    onChange: (v: string) => void,
  ): HTMLSelectElement {
    const row = document.createElement('div');
    const label = document.createElement('div');
    label.textContent = name;
    row.appendChild(label);

    const select = document.createElement('select');
    Object.assign(select.style, { width: '100%', marginTop: '4px' });
    for (const opt of options) {
      const o = document.createElement('option');
      o.value = opt;
      o.textContent = opt;
      select.appendChild(o);
    }
    select.addEventListener('change', () => onChange(select.value));
    row.appendChild(select);

    this.root.appendChild(row);
    return select;
  }

  private addCheckbox(name: string, initial: boolean, onToggle: () => void): void {
    const row = document.createElement('label');
    Object.assign(row.style, { display: 'flex', gap: '8px', marginBottom: '6px', cursor: 'pointer' });

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = initial;
    box.addEventListener('change', () => onToggle());

    const text = document.createElement('span');
    text.textContent = name;

    row.appendChild(box);
    row.appendChild(text);
    this.root.appendChild(row);
  }

  private addButton(label: string, onClick: () => void): void {
    const btn = document.createElement('button');
    btn.textContent = label;
    Object.assign(btn.style, {
      width: '100%',
      padding: '8px',
      marginTop: '4px',
      background: '#1a1540',
      color: '#9bf6ff',
      border: '1px solid #00e5ff',
      borderRadius: '6px',
      font: '13px monospace',
      cursor: 'pointer',
    });
    btn.addEventListener('click', () => onClick());
    this.root.appendChild(btn);
  }
}
