import { describe, it, expect } from 'vitest';
import { ScoreSystem } from './ScoreSystem.ts';
import { createInitialState, type GameState } from '../state/GameState.ts';
import type { BrickType } from '../entities/Brick.ts';

function stateWithBreaks(types: BrickType[], paddleHit = false): GameState {
  const s = createInitialState(1);
  s.frame.paddleHit = paddleHit;
  s.frame.brickBreaks = types.map((type) => ({ x: 0, y: 0, type }));
  return s;
}

describe('ScoreSystem', () => {
  const sys = new ScoreSystem();

  it('scores the first brick at 1x', () => {
    const s = stateWithBreaks(['standard']);
    sys.update(s);
    expect(s.score).toBe(100);
    expect(s.multiplier).toBeCloseTo(1.25, 5);
  });

  it('builds the multiplier across a chain of breaks in one step', () => {
    const s = stateWithBreaks(['standard', 'standard', 'standard']);
    sys.update(s);
    // 100*1.00 + 100*1.25 + 100*1.50 = 375
    expect(s.score).toBe(375);
    expect(s.multiplier).toBeCloseTo(1.75, 5);
  });

  it('carries the multiplier across steps until a paddle touch', () => {
    const s = stateWithBreaks(['standard']);
    sys.update(s); // multiplier -> 1.25
    s.frame.brickBreaks = [{ x: 0, y: 0, type: 'standard' }];
    s.frame.paddleHit = false;
    sys.update(s); // scores at 1.25
    expect(s.score).toBe(100 + 125);
    expect(s.multiplier).toBeCloseTo(1.5, 5);
  });

  it('resets the multiplier to 1 on a paddle touch', () => {
    const s = stateWithBreaks(['standard', 'standard', 'standard']);
    sys.update(s); // multiplier climbs to 1.75
    s.frame.brickBreaks = [];
    s.frame.paddleHit = true;
    sys.update(s);
    expect(s.multiplier).toBe(1);
  });

  it('uses per-type base points', () => {
    const s = stateWithBreaks(['core']);
    sys.update(s);
    expect(s.score).toBe(500);
  });
});
