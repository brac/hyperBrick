import { EventBus } from './EventBus.ts';

// Continuous, per-frame input the paddle reads. Discrete one-shot actions
// (launch/pause/restart) go through the EventBus instead.
export interface InputState {
  moveX: number; // -1 (left) .. 1 (right)
  moveY: number; // -1 (up) .. 1 (down) — paddle vertical band
}

const STICK_DEADZONE = 0.25;

// Standard-gamepad button indices.
const BTN_A = 0; // launch
const BTN_START = 9; // pause

export class Input {
  private bus: EventBus;
  private down = new Set<string>();
  private state: InputState = { moveX: 0, moveY: 0 };

  // Gamepad button edge-detection (no events, must poll).
  private prevButtons: boolean[] = [];

  constructor(bus: EventBus) {
    this.bus = bus;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  get current(): InputState {
    return this.state;
  }

  // Called once per frame by the Game loop. Merges keyboard + gamepad into the
  // movement axes and edge-detects gamepad buttons for discrete events.
  poll(): void {
    let x = this.keyboardAxis('ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD');
    let y = this.keyboardAxis('ArrowUp', 'KeyW', 'ArrowDown', 'KeyS');

    const pad = this.firstGamepad();
    if (pad) {
      if (x === 0) x = deadzone(pad.axes[0] ?? 0);
      if (y === 0) y = deadzone(pad.axes[1] ?? 0);
      this.pollGamepadButtons(pad);
    }

    this.state.moveX = x;
    this.state.moveY = y;
  }

  private keyboardAxis(negA: string, negB: string, posA: string, posB: string): number {
    const neg = this.down.has(negA) || this.down.has(negB);
    const pos = this.down.has(posA) || this.down.has(posB);
    return (pos ? 1 : 0) - (neg ? 1 : 0);
  }

  private firstGamepad(): Gamepad | null {
    const pads = navigator.getGamepads?.() ?? [];
    for (const p of pads) {
      if (p) return p;
    }
    return null;
  }

  private pollGamepadButtons(pad: Gamepad): void {
    const pressed = (i: number) => pad.buttons[i]?.pressed ?? false;
    if (pressed(BTN_A) && !this.prevButtons[BTN_A]) this.bus.emit('launch');
    if (pressed(BTN_START) && !this.prevButtons[BTN_START]) this.bus.emit('pause');
    this.prevButtons[BTN_A] = pressed(BTN_A);
    this.prevButtons[BTN_START] = pressed(BTN_START);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    // Ignore auto-repeat for discrete actions.
    if (!this.down.has(e.code)) {
      switch (e.code) {
        case 'Space':
          this.bus.emit('launch');
          break;
        case 'Escape':
          this.bus.emit('pause');
          break;
        case 'KeyR':
          this.bus.emit('restart');
          break;
        case 'KeyE':
          this.bus.emit('reroll');
          break;
        case 'Digit1':
          this.bus.emit('pick1');
          break;
        case 'Digit2':
          this.bus.emit('pick2');
          break;
        case 'Digit3':
          this.bus.emit('pick3');
          break;
        case 'Digit4':
          this.bus.emit('pick4');
          break;
        case 'Digit5':
          this.bus.emit('pick5');
          break;
      }
    }
    this.down.add(e.code);
    // Stop arrows/space from scrolling the page.
    if (MOVEMENT_AND_ACTION.has(e.code)) e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };
}

const MOVEMENT_AND_ACTION = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
]);

function deadzone(v: number): number {
  return Math.abs(v) < STICK_DEADZONE ? 0 : v;
}
