import { describe, expect, it } from 'vitest';
import { comboTier, countDown, finishCombo, landedOn, resultOf } from '../src/core/combo';
import { comboTicks } from '../src/core/perks';

const COMBO_TICKS = comboTicks(0);
import { createSim, stepSim } from '../src/core/simulation';

const player = () => createSim(1, [0]).players[0]!;
function climb(...floors: number[]) {
  const p = player();
  for (const f of floors) { p.topFloor = Math.max(p.topFloor, f); landedOn(p, f); }
  return p;
}

describe('combo', () => {
  it('starts with a jump of 2 floors and adds up the floors', () => {
    expect(climb(1).comboFloors).toBe(0);
    const p = climb(1, 3, 8, 10);
    expect([p.comboFloors, p.comboJumps, p.comboTicks]).toEqual([9, 3, COMBO_TICKS]);
  });
  it.each([['one floor up', 11], ['the same floor', 10], ['a lower floor', 7]])('ends on %s', (_n, floor) => {
    const p = climb(5, 10, floor);
    expect([p.comboFloors, p.comboTicks, p.bonus, p.bestCombo]).toEqual([0, 0, 100, 10]);
  });
  it('ends exactly when the 3 seconds are over, and every good jump refills them', () => {
    const p = climb(5, 10);
    for (let i = 1; i < COMBO_TICKS; i++) countDown(p);
    expect(p.comboFloors).toBe(10);
    landedOn(p, 12);
    expect(p.comboTicks).toBe(180);
    for (let i = 0; i < COMBO_TICKS; i++) countDown(p);
    expect([p.comboFloors, p.bonus]).toEqual([0, 144]);
  });
  it('a single jump is not a combo', () => {
    const p = climb(5, 6);
    expect([p.bonus, p.bestCombo]).toEqual([0, 0]);
  });
  it('knows its thresholds', () => {
    expect([0, 9, 10, 20, 34, 35, 50, 75, 99, 100, 150, 199, 200, 500].map(comboTier)).toEqual([0, 0, 1, 2, 2, 3, 4, 5, 5, 6, 7, 7, 8, 8]);
  });
});

describe('score', () => {
  it('10 points for each new highest floor, never for the same one twice', () => {
    expect(resultOf(climb(1, 2, 1, 2, 3)).score).toBe(30);
  });
  it('a combo of 20 floors gives 400 points, also while it is still running', () => {
    const p = climb(5, 10, 15, 20);
    expect(resultOf(p)).toEqual({ score: 600, floor: 20, combo: 20 });
    finishCombo(p);
    expect(resultOf(p)).toEqual({ score: 600, floor: 20, combo: 20 });
  });
  it('falling counts the open combo', () => {
    const s = createSim(1, [0]), p = s.players[0]!;
    Object.assign(p, { topFloor: 12, lastFloor: 12, comboFloors: 8, comboJumps: 3, comboTicks: 100, y: 0, floor: -1, cameraY: 20 });
    stepSim(s, []);
    expect([p.alive, p.bonus, p.bestCombo, resultOf(p).score]).toEqual([0, 64, 8, 184]);
  });
});
