import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { BODY, CRUMBLE, ELEMENTS_FROM, SPRING, STEP_HZ, TOWER, VIEW_HEIGHT, ZONES } from '../src/core/config';
import { isGone, Kind, LAYOUTS, layoutAt, moves, offsetAt, type Platform } from '../src/core/elements';
import { Button } from '../src/core/input';
import { AIR } from '../src/core/movement';
import { createSim, loadSim, saveSim, stepSim, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { InputLog, makeReplay, verifyReplay } from '../src/services/replay';
import { play } from './bot';

/** The first tower and floor with such a platform. */
function find(want: (p: Platform, floor: number) => boolean, from = ELEMENTS_FROM): { seed: number; floor: number } {
  for (let seed = 1; seed < 50; seed++) for (let floor = from; floor < 1400; floor++) if (want(platformAt(seed, floor), floor)) return { seed, floor };
  throw new Error('no such platform');
}
const press = (s: SimState, buttons: number): void => stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]);
/** Drops the player on a floor from just above it. */
function dropOn(seed: number, floor: number): SimState {
  const s = createSim(seed, [0], floor), p = s.players[0]!;
  Object.assign(p, { y: floorY(floor) + 0.3, floor: AIR, crackFloor: -1, lastFloor: floor - 2 });
  for (let i = 0; i < 20 && p.floor === AIR; i++) press(s, 0);
  expect(p.floor).toBe(floor);
  return s;
}

describe('elements of the tower', () => {
  it('start at floor 120 and each zone brings its own', () => {
    const share = (from: number, to: number, test: (p: Platform) => boolean) => {
      let n = 0;
      for (let seed = 1; seed <= 100; seed++) for (let f = from; f < to; f++) if (test(platformAt(seed, f))) n++;
      return n / (100 * (to - from));
    };
    const kind = (k: number) => (p: Platform) => p.kind === k;
    expect(share(0, ELEMENTS_FROM, (p) => moves(p) || (p.kind !== Kind.Plain && p.kind !== Kind.Gap))).toBe(0);
    for (const [from, to] of [[120, 200], [200, 300], [300, 450], [450, 650], [650, 900], [900, 1400]] as const) expect(share(from, to, moves)).toBeGreaterThan(0.08);
    expect(share(120, 160, kind(Kind.Crumble))).toBe(0);
    expect(share(160, 200, kind(Kind.Crumble))).toBeGreaterThan(0.05);
    expect(share(0, 200, kind(Kind.Spring))).toBe(0);
    expect(share(200, 300, kind(Kind.Spring))).toBeGreaterThan(0.08);
    expect(share(0, 300, kind(Kind.Ice))).toBe(0);
    expect(share(300, 450, kind(Kind.Ice))).toBeGreaterThan(0.2);
  });
  it('Orbit has longer rows of moving floors', () => {
    let longest = 0;
    for (let seed = 1; seed < 30; seed++) for (let f = 450, row = 0; f < 650; f++) { row = moves(platformAt(seed, f)) ? row + 1 : 0; longest = Math.max(longest, row); }
    expect(longest).toBeGreaterThanOrEqual(5);
  });
  it('beyond time every hundred floors has another layout', () => {
    expect([899, 900, 1000, 1100, 1200, 1300, 1400].map((f) => LAYOUTS[layoutAt(f)])).toEqual(['free', 'free', 'zigzag', 'spiral', 'column', 'pairs', 'free']);
    const middles = (from: number) => Array.from({ length: 60 }, (_, i) => { const p = platformAt(4, from + 26 + (i % 22)); return (p.left + p.right) / 2; });
    expect(middles(1200).every((x) => x > 2.5 && x < TOWER.width - 2.5)).toBe(true);
    expect(middles(1000).filter((x) => Math.abs(x - TOWER.width / 2) > 1).length).toBeGreaterThan(40);
  });

  it('a moving platform stays in the tower, moves smoothly and carries the player', () => {
    const { seed, floor } = find(moves), p = platformAt(seed, floor);
    for (let t = 0; t < 3000; t++) {
      const at = offsetAt(p, t);
      expect(p.left + at).toBeGreaterThanOrEqual(-1e-9);
      expect(p.right + at).toBeLessThanOrEqual(TOWER.width + 1e-9);
      expect(Math.abs(offsetAt(p, t + 1) - at) * STEP_HZ).toBeLessThan(5);
    }
    const s = createSim(seed, [0], floor), me = s.players[0]!, first = me.x, off = offsetAt(p, 0);
    let moved = 0;
    for (let i = 0; i < 90; i++) {
      press(s, 0);
      expect(me.floor).toBe(floor);
      expect(me.x - offsetAt(p, s.tick)).toBeCloseTo(first - off, 9);
      moved = Math.max(moved, Math.abs(me.x - first));
    }
    expect(moved).toBeGreaterThan(0.5);
  });
  it('a jump straight up from a moving platform lands on it again', () => {
    const { seed, floor } = find((p) => moves(p) && p.right - p.left >= 4);
    const s = createSim(seed, [0], floor), p = s.players[0]!;
    // The floor above is out of reach here: only the way down matters.
    p.vx = 0;
    press(s, Button.Jump);
    p.vy = 9;
    while (p.floor === AIR && s.tick < 200) press(s, 0);
    expect(p.floor).toBe(floor);
  });

  it('a crumbling platform holds for its time, falls apart, and comes back', () => {
    const { seed, floor } = find((p) => p.kind === Kind.Crumble), s = dropOn(seed, floor), p = s.players[0]!;
    let held = 0;
    while (p.floor === floor) { press(s, 0); held++; }
    expect(held).toBe(CRUMBLE.holdS * STEP_HZ);
    expect(isGone(floor, p.crackFloor, p.crackTicks)).toBe(true);
    for (let i = held; i < CRUMBLE.backS * STEP_HZ; i++) { p.cameraY = -1000; press(s, 0); } // falling must not end the run
    expect([p.crackFloor, p.crackTicks]).toEqual([-1, 0]);
  });
  it('landing on it again does not start the time anew', () => {
    const { seed, floor } = find((p) => p.kind === Kind.Crumble), s = dropOn(seed, floor), p = s.players[0]!;
    for (let i = 0; i < 20; i++) press(s, 0);
    const ticks = p.crackTicks;
    Object.assign(p, { y: floorY(floor) + 0.1, floor: AIR, vy: 0 });
    for (let i = 0; i < 6; i++) press(s, 0);
    expect(p.floor).toBe(floor);
    expect(p.crackTicks).toBe(ticks + 6);
  });

  it('a spring gives 3 floors from a standstill, and never more than fits on the screen', () => {
    const { seed, floor } = find((p) => p.kind === Kind.Spring);
    for (const combo of [0, 250]) {
      const s = createSim(seed, [0], floor), p = s.players[0]!;
      Object.assign(p, { vx: combo ? 12 : 0, comboFloors: combo, comboJumps: combo ? 9 : 0, comboTicks: combo ? 180 : 0 });
      press(s, Button.Jump);
      let top = 0;
      while (p.vy > 0) { press(s, 0); top = Math.max(top, p.y); expect(p.y + BODY.height - p.cameraY).toBeLessThan(VIEW_HEIGHT); }
      const floors = (top - floorY(floor)) / TOWER.floorGap;
      if (combo) expect(floors).toBeGreaterThan(9); else expect(Math.floor(floors)).toBe(3);
      expect(floors).toBeLessThan((SPRING.most * SPRING.most) / 80 / TOWER.floorGap + 0.1);
    }
  });
  it('ice lets the player slide much further', () => {
    const slide = (kind: number) => {
      const { seed, floor } = find((p) => p.kind === kind && !moves(p) && p.right - p.left >= 5.5, 200), s = createSim(seed, [0], floor), p = s.players[0]!;
      const start = (p.x = platformAt(seed, floor).left + 0.2);
      p.vx = 4;
      for (let i = 0; i < 40; i++) press(s, 0);
      return p.x - start;
    };
    expect(slide(Kind.Ice)).toBeGreaterThan(slide(Kind.Plain) * 3);
  });
});

it('high runs through all elements replay exactly and survive saving at any step', () => {
  const seen = new Set<string>();
  for (const [seed, start] of [[11, 1105], [12, 310], [12, 480], [14, 700], [15, 950], [16, 1120], [17, 260], [18, 730]] as const) {
    const a = createSim(seed, [0], start);
    let b = createSim(seed, [0], start);
    for (let i = 0; i < 1500; i++) {
      const buttons = (i % 40 < 20 ? Button.Right : Button.Left) | (i % 9 < 3 ? Button.Jump : 0);
      press(a, buttons);
      if (i % 50 === 0) b = loadSim(saveSim(b));
      press(b, buttons);
      const p = a.players[0]!, f = p.floor === AIR ? null : platformAt(seed, p.floor);
      if (f) { seen.add(`kind ${f.kind}`); if (moves(f)) seen.add('moving'); }
      expect(checksum(b)).toBe(checksum(a));
    }
  }
  expect([...seen].sort()).toEqual(['kind 0', 'kind 1', 'kind 2', 'kind 3', 'moving']);
});
it('a whole climb of a good player gives the same result again', () => {
  let best = 0;
  for (const seed of [78, 155, 386]) {
    const log = new InputLog();
    let tick = 0;
    const sim = play(seed, { jitter: 1, lag: 2, reach: 5 }, 400 * STEP_HZ, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }));
    expect(verifyReplay(makeReplay(sim, log))).toBe(true);
    best = Math.max(best, sim.players[0]!.topFloor);
  }
  expect(best).toBeGreaterThan(ZONES[3]);
}, 60_000);
