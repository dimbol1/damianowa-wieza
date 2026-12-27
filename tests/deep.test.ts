import { describe, expect, it } from 'vitest';
import { BOOST, COMBO, DEEP, HAZARD, SHIFT_MOST, STEP_HZ, TOWER, ZONES } from '../src/core/config';
import { isCentury, Kind, LAYOUTS, layoutAt, moves, type Platform } from '../src/core/elements';
import { Boost, BUG_WARN, bugFloor, ECLIPSE_END, Hazard, hazardNow, shiftNow } from '../src/core/events';
import { AIR } from '../src/core/movement';
import { createSim, loadSim, saveSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { playReplay, InputLog, makeReplay, verifyReplay } from '../src/services/replay';
import { play } from './bot';
import { oldTower, TOWER_V071 } from './oldTower';

const [, , , , , , , BEYOND, GLITCH, INFINITY] = ZONES;
const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const press = (s: SimState, buttons = 0, steps = 1): void => { for (let i = 0; i < steps; i++) stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]); };
const middle = (p: Platform): number => (p.left + p.right) / 2, width = (p: Platform): number => p.right - p.left;
function find(want: (p: Platform, floor: number) => boolean, from: number = GLITCH, to = 3500): { seed: number; floor: number } {
  for (const seed of SEEDS) for (let floor = from; floor < to; floor++) if (want(platformAt(seed, floor), floor)) return { seed, floor };
  throw new Error('no such platform');
}
/** Stands on this floor with the view around it. */
function on(seed: number, floor: number, before: Partial<PlayerState> = {}): { s: SimState; p: PlayerState } {
  const s = createSim(seed, [0], floor), p = s.players[0]!;
  Object.assign(p, before);
  return { s, p };
}
/** Lands on it for the first time. */
function land(seed: number, floor: number): { s: SimState; p: PlayerState } {
  const { s, p } = on(seed, floor, { y: floorY(floor) + 0.2, floor: AIR, topFloor: floor - 1, lastFloor: floor - 1, boostFloor: floor + 20 });
  while (p.floor === AIR) press(s);
  return { s, p };
}
const hold = (p: PlayerState): void => { p.cameraY = p.y - 6; p.cameraV = p.scrollV = 0; };

it('floors 0-1499 are exactly those of v0.7.1', () => { expect(oldTower()).toEqual(TOWER_V071); });

describe('the tower above 1500', () => {
  it('neighbours are never too far apart, also when a bug has moved one, and nothing is narrower than is fair', () => {
    for (const seed of SEEDS) for (let f = GLITCH; f < 7000; f++) {
      const a = platformAt(seed, f), b = platformAt(seed, f + 1);
      expect(width(a)).toBeGreaterThanOrEqual(DEEP.narrowest);
      for (const [x, y] of [[0, 0], [a.shift, 0], [0, b.shift]] as const) {
        const d = middle(b) + y - middle(a) - x;
        if (Math.max(Math.abs(d + b.hi - a.lo), Math.abs(d + b.lo - a.hi)) > SHIFT_MOST + 1e-9 && !(moves(a) && moves(b) && a.period === b.period)) throw new Error(`${seed}/${f}: ${d}`);
      }
      if (a.left + a.shift < 0 || a.right + a.shift > TOWER.width) throw new Error(`${seed}/${f} leaves the tower`);
    }
  });
  it('platforms get narrower all the way', () => {
    const average = (from: number): number => { let sum = 0; for (const seed of SEEDS) for (let f = from; f < from + 500; f++) sum += width(platformAt(seed, f)); return sum / SEEDS.length / 500; };
    const all = [2500, 3500, 4500].map(average);
    expect(all[1]).toBeLessThan(all[0]!);
    expect(all[2]).toBeLessThan(all[1]!);
  });
  it('infinity changes its layout every 100 floors, the glitch repeats four platforms three times', () => {
    expect([1499, 1500, 2499, 2500].map(isCentury)).toEqual([true, false, false, true]);
    expect([900, 1400, 1500, 2400, 2500, 2600, 2700, 2800, 2900, 3000].map((f) => LAYOUTS[layoutAt(f)])).toEqual(['free', 'free', 'free', 'free', 'free', 'zigzag', 'spiral', 'column', 'pairs', 'free']);
    for (const seed of SEEDS) for (let f = 1526; f < 1530; f++) for (const n of [4, 8]) expect(middle(platformAt(seed, f + n))).toBe(middle(platformAt(seed, f)));
  });
  it('Ctrl+Z is rare and never lies below the glitch, Supernova is only in infinity', () => {
    for (const seed of SEEDS) {
      const at = (boost: number, from: number, to: number): number[] => Array.from({ length: to - from }, (_, i) => from + i).filter((f) => platformAt(seed, f).boost === boost);
      expect(at(Boost.Undo, 0, GLITCH)).toEqual([]);
      expect(at(Boost.Undo, INFINITY, 4000)).toEqual([]);
      const undo = at(Boost.Undo, GLITCH, INFINITY);
      expect(undo.length).toBe(10);
      expect(undo[0]).toBeLessThan(GLITCH + 25);
      expect(at(Boost.Nova, 0, INFINITY)).toEqual([]);
      expect(at(Boost.Nova, INFINITY, INFINITY + 500).length).toBe(20);
    }
  });
});

describe('Ctrl+Z', () => {
  const { seed, floor } = find((p) => p.boost === Boost.Undo && !moves(p));
  it('undoes one fall, before the rope is asked, and two of them are still one', () => {
    const { s, p } = on(seed, floor);
    p.x = platformAt(seed, floor).left + platformAt(seed, floor).boostX;
    press(s);
    expect([p.undo, p.boost, p.boostFloor]).toEqual([1, 0, floor]);
    p.boostFloor = -1;
    press(s);
    expect(p.undo).toBe(1);
    const fallOut = (): void => { Object.assign(p, { y: p.cameraY - 3, floor: AIR, vy: -20 }); press(s); };
    p.perks = 256; // the rope once
    fallOut();
    expect([p.alive, p.undo, p.rescues, p.vy > 25]).toEqual([1, 0, 0, true]);
    fallOut();
    expect([p.alive, p.rescues]).toEqual([1, 1]);
    fallOut();
    expect(p.alive).toBe(0);
  });
  it('leaves the boost at work alone', () => {
    const { s, p } = on(seed, floor, { boost: Boost.Nova, boostLeft: 2 });
    p.x = platformAt(seed, floor).left + platformAt(seed, floor).boostX;
    press(s);
    expect([p.undo, p.boost, p.boostLeft]).toEqual([1, Boost.Nova, 2]);
  });
});

describe('Supernova', () => {
  it('three jumps count double for the combo, one that breaks it does not use it up', () => {
    const { seed, floor } = find((p, f) => p.boost === Boost.Nova && !moves(p) && [2, 4, 6, 8].every((n) => { const q = platformAt(1, f + n); return !!q; }), INFINITY);
    const { s, p } = on(seed, floor);
    p.x = platformAt(seed, floor).left + platformAt(seed, floor).boostX;
    press(s);
    expect([p.boost, p.boostLeft]).toEqual([Boost.Nova, BOOST.novaJumps]);
    const combos: number[] = [];
    let f = floor;
    for (let n = 0; n < 4; n++) {
      do f++; while (f - p.lastFloor < COMBO.minFloors || platformAt(seed, f).kind === Kind.Gap);
      const gained = f - p.lastFloor, had = p.comboFloors, q = platformAt(seed, f);
      Object.assign(p, { floor: AIR, y: floorY(f) + 0.1, vy: -1, x: middle(q), boostFloor: f + 5, crackFloor: AIR });
      // Moving ones are met wherever they are.
      for (let i = 0; i < 9 && p.floor === AIR; i++) { p.x = Math.max(0.4, Math.min(TOWER.width - 0.4, p.x)); hold(p); press(s); }
      if (p.lastFloor !== f) { f = p.lastFloor; n--; continue; }
      combos.push((p.comboFloors - had) / gained);
    }
    expect(combos).toEqual([2, 2, 2, 1]);
    expect(p.boost).toBe(0);
  });
});

describe('hazards', () => {
  it('Bug: the platform waits 1.2 s, then stands where its outline was, and never comes back into the view', () => {
    const { seed, floor } = find((p) => p.hazard === Hazard.Bug && !moves(p) && p.kind === Kind.Plain), { s, p } = land(seed, floor), target = floor + platformAt(seed, floor).aim, plat = platformAt(seed, target);
    expect([hazardNow(p, seed), bugFloor(p, seed)]).toEqual([Hazard.Bug, target]);
    expect(Math.abs(plat.shift)).toBeGreaterThanOrEqual(HAZARD.bugLeast);
    const stands = (x: number): boolean => { const copy = loadSim(saveSim(s)), q = copy.players[0]!; Object.assign(q, { x, y: floorY(target) + 0.05, vy: -5, vx: 0, floor: AIR }); press(copy); return q.floor === target; };
    // The far end, which only one of the two places has.
    const side = Math.sign(plat.shift), here = side > 0 ? plat.left : plat.right, there = (side > 0 ? plat.right : plat.left) + plat.shift;
    for (let i = p.hazardTicks; i < BUG_WARN - 1; i++) { hold(p); press(s); expect(shiftNow(p, seed, target, plat)).toBe(0); }
    expect([stands(here), stands(there)]).toEqual([true, false]);
    hold(p); press(s, 0, 2);
    expect([stands(here), stands(there)]).toEqual([false, true]);
    for (let i = 0; i < 20 * STEP_HZ; i++) { hold(p); press(s); }
    expect(shiftNow(p, seed, target, plat)).toBe(plat.shift);
    p.cameraY = floorY(target + 2);
    p.y = p.cameraY + 6; p.floor = AIR; p.vy = 0;
    press(s);
    expect(p.hazardFloor).toBe(-1);
  });
  it('Eclipse: 3 s, and the climb is the same as without it', () => {
    const { seed, floor } = find((p) => p.hazard === Hazard.Eclipse && !moves(p) && p.kind === Kind.Plain, INFINITY), { s, p } = land(seed, floor);
    const plain = loadSim(saveSim(s)), q = plain.players[0]!;
    let steps = 0;
    while (p.hazardFloor >= 0) { q.hazardFloor = -1; q.hazardTicks = 0; for (const x of [p, q]) hold(x); press(s, 2); press(plain, 2); steps++; expect([p.x, p.y, p.vx]).toEqual([q.x, q.y, q.vx]); if (steps > 999) break; }
    expect(steps + 1).toBeGreaterThanOrEqual(ECLIPSE_END);
    expect(steps).toBeLessThanOrEqual(ECLIPSE_END);
  });
});

it('a climb through the new zones can be saved in the middle and played again', () => {
  const log = new InputLog();
  let tick = 0;
  const sim = play(3, { jitter: 0, lag: 1, reach: 5 }, 14 * 60 * STEP_HZ, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), 1024 * 2 + 1023);
  expect(sim.players[0]!.topFloor).toBeGreaterThan(INFINITY);
  const replay = makeReplay(sim, log);
  expect(verifyReplay(replay)).toBe(true);
  expect(playReplay(replay)).toEqual(sim);
  expect(BEYOND).toBe(900);
}, 30000);
