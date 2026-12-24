import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { FixedStep } from '../src/core/fixedStep';
import type { InputFrame } from '../src/core/input';
import { Rng } from '../src/core/rng';
import { createSim, loadSim, saveSim, stepSim } from '../src/core/simulation';

const inputsAt = (tick: number): InputFrame[] => [
  { tick, playerId: 0, buttons: tick % 7 < 3 ? 4 : 1 },
  { tick, playerId: 1, buttons: tick % 5 < 2 ? 2 : 0 },
];
const run = (seed: number, steps: number) => {
  const s = createSim(seed, [0, 1]);
  for (let i = 0; i < steps; i++) stepSim(s, inputsAt(i));
  return s;
};

describe('rng', () => {
  it('repeats a sequence for a seed, and matches fixed reference values', () => {
    const a = new Rng(1);
    expect([a.uint32(), a.uint32(), a.uint32()]).toEqual([2693262067, 11749833, 2265367787]);
  });
  it('keeps floats and ints in range', () => {
    const r = new Rng(99);
    for (let i = 0; i < 5000; i++) {
      const f = r.float();
      expect(f >= 0 && f < 1).toBe(true);
      expect(r.int(6)).toBeLessThan(6);
    }
  });
});

describe('simulation', () => {
  it('is deterministic for the same seed and inputs', () => {
    expect(checksum(run(42, 3600))).toBe(checksum(run(42, 3600)));
    expect(checksum(run(42, 3600))).not.toBe(checksum(run(43, 3600)));
  });
  it('continues identically after save and load', () => {
    const whole = run(7, 600);
    const half = loadSim(saveSim(run(7, 300)));
    for (let i = 300; i < 600; i++) stepSim(half, inputsAt(i));
    expect(checksum(half)).toBe(checksum(whole));
  });
  it('keeps players independent and ignores inputs for another tick', () => {
    const s = createSim(1, [0, 1]);
    stepSim(s, [{ tick: 0, playerId: 1, buttons: 4 }, { tick: 5, playerId: 0, buttons: 4 }]);
    expect(s.players.map((p) => p.jumpPresses)).toEqual([0, 1]);
  });
});

describe('fixed step', () => {
  it.each([30, 60, 90, 120])('runs 60 steps per second at %i FPS', (fps) => {
    const f = new FixedStep();
    let steps = 0;
    for (let i = 0; i < fps * 10; i++) steps += f.advance(1000 / fps);
    expect(Math.abs(steps - 600)).toBeLessThanOrEqual(1);
  });
  it('asks for a pause after a long freeze and does not catch up', () => {
    const f = new FixedStep();
    expect(f.advance(5000)).toBe(-1);
    expect(f.advance(0)).toBe(0);
  });
});
