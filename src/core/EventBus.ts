// Minimal typed pub/sub. Decouples input and one-shot game events from the
// systems that react to them. Discrete events only (Launch, Pause, Restart) —
// continuous state (paddle direction held this frame) lives in InputState, not
// here.

export type GameEvent =
  | 'launch'
  | 'pause'
  | 'restart'
  | 'pick1'
  | 'pick2'
  | 'pick3'
  | 'pick4'
  | 'pick5'
  | 'reroll';

type Handler = () => void;

export class EventBus {
  private handlers: Record<GameEvent, Handler[]> = {
    launch: [],
    pause: [],
    restart: [],
    pick1: [],
    pick2: [],
    pick3: [],
    pick4: [],
    pick5: [],
    reroll: [],
  };

  on(event: GameEvent, handler: Handler): void {
    this.handlers[event].push(handler);
  }

  emit(event: GameEvent): void {
    const list = this.handlers[event];
    for (let i = 0; i < list.length; i++) list[i]();
  }
}
