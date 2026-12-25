import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { BOOST, HAZARD, MOVE, SPRING, STEP_HZ, TOWER, ZONES } from '../src/core/config';
import { Kind, moves, offsetAt, type Platform } from '../src/core/elements';
import { BOLT_END, BOLT_WARN, Boost, boltFloor, boostTicks, GUST_END, GUST_WARN, Hazard } from '../src/core/events';
import { Button } from '../src/core/input';
import { AIR, jumpSpeed } from '../src/core/movement';
import { createSim, loadSim, saveSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { InputLog, makeReplay, playReplay, verifyReplay } from '../src/services/replay';
import { play } from './bot';

const { Left, Right, Jump } = Button;
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const press = (s: SimState, buttons: number, steps = 1): void => { for (let i = 0; i < steps; i++) stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]); };
function find(want: (p: Platform, floor: number) => boolean, from = 0, to = 300): { seed: number; floor: number } {
  for (const seed of SEEDS) for (let floor = from; floor < to; floor++) if (want(platformAt(seed, floor), floor)) return { seed, floor };
  throw new Error('no such platform');
}
/** Stands on a floor with this boost, next to it, and takes one step. */
function take(boost: number, before: Partial<PlayerState> = {}): { s: SimState; p: PlayerState; floor: number } {
  const { seed, floor } = find((p) => p.boost === boost && !moves(p)), s = createSim(seed, [0], floor), p = s.players[0]!, plat = platformAt(seed, floor);
  Object.assign(p, { x: plat.left + plat.boostX, ...before });
  press(s, before.buttons ?? 0);
  return { s, p, floor };
}
/** Lands for the first time on a floor where a hazard starts. */
function start(hazard: number): { s: SimState; p: PlayerState; floor: number; seed: number; aim: number } {
  const { seed, floor } = find((p) => p.hazard === hazard && !moves(p)), s = createSim(seed, [0], floor), p = s.players[0]!;
  Object.assign(p, { y: floorY(floor) + 0.2, floor: AIR, topFloor: floor - 1, lastFloor: floor - 1, boostFloor: floor + 20 });
  while (p.floor === AIR) press(s, 0);
  expect([p.floor, p.hazardFloor]).toEqual([floor, floor]);
  return { s, p, floor, seed, aim: platformAt(seed, floor).aim };
}
/** Hangs below the lowest floor, away from the walls, so only the air counts. */
const hang = (p: PlayerState): void => void Object.assign(p, { floor: AIR, x: 5, y: -10, vx: 0, vy: 0 });
/** Falls without the camera, which would end the run. */
const fall = (s: SimState, buttons: number, steps = 1): void => { for (let i = 0; i < steps; i++) { const p = s.players[0]!; p.cameraY = p.y - 13; p.cameraV = 0; press(s, buttons); } };

describe('rhythm of the zones', () => {
  const middle = (p: Platform): number => (p.left + p.right) / 2, width = (p: Platform): number => p.right - p.left;
  it('street: even widths and small steps', () => {
    for (const seed of SEEDS) for (let f = 2; f < 50; f++) {
      if (f === 25 || f === 26) continue;
      const a = platformAt(seed, f - 1), b = platformAt(seed, f);
      expect(width(b)).toBe(f < 25 ? 5 : 4.5);
      expect(Math.abs(middle(b) - middle(a))).toBeLessThanOrEqual(2);
    }
  });
  it('roofs: three close together, then a big step', () => {
    for (const seed of SEEDS) for (let f = 56; f + 3 < 75; f += 3) {
      const [a, b, c, next] = [0, 1, 2, 3].map((i) => middle(platformAt(seed, f + i))) as [number, number, number, number];
      expect(Math.max(Math.abs(b - a), Math.abs(c - a))).toBeLessThanOrEqual(1);
      expect(Math.abs(next - a)).toBeGreaterThanOrEqual(4);
    }
  });
  it('clouds: left and right in turn', () => {
    for (const seed of SEEDS) for (let f = 127; f < 145; f++) expect((middle(platformAt(seed, f)) - 5) * (middle(platformAt(seed, f - 1)) - 5)).toBeLessThan(0);
  });
  it('storm: three narrow ones, then a wide one', () => {
    for (const seed of SEEDS) for (let f = 206; f < 225; f++) if ((f - 206) % 4 === 3) expect(width(platformAt(seed, f))).toBe(5); else expect(width(platformAt(seed, f))).toBeLessThanOrEqual(3);
  });
});

describe('places of boosts and hazards', () => {
  it('one boost in about 25 floors, each zone its own, none below floor 25', () => {
    for (const seed of SEEDS) {
      const found = Array.from({ length: 300 }, (_, f) => f).filter((f) => platformAt(seed, f).boost);
      expect(found[0]).toBeGreaterThan(25);
      expect(found.length).toBeGreaterThanOrEqual(10);
      expect(found.length).toBeLessThanOrEqual(11);
      for (const f of found) {
        const p = platformAt(seed, f);
        expect(p.boost).toBe(ZONES.findIndex((z) => z > f));
        expect(p.kind).toBe(Kind.Plain);
        expect(p.boostX).toBeGreaterThanOrEqual(0.75);
        expect(p.boostX).toBeLessThanOrEqual(p.right - p.left - 0.75);
        if (p.boost === Boost.Chimney) expect(platformAt(seed, f + BOOST.chimneyFloors).kind).not.toBe(Kind.Gap);
      }
    }
  });
  it('no hazard on the street and on the first floors of a zone, the first one is easy, and lightning never strikes a gap', () => {
    const bad = (p: Platform): boolean => p.hazard !== 0 || p.kind === Kind.Gap;
    for (const seed of SEEDS) {
      for (let f = 0; f < 50; f++) expect(bad(platformAt(seed, f))).toBe(false);
      for (const zone of [50, 120, 200]) {
        for (let f = zone; f < zone + HAZARD.quietFloors; f++) expect(bad(platformAt(seed, f))).toBe(false);
        expect(Array.from({ length: 4 }, (_, i) => platformAt(seed, zone + HAZARD.quietFloors + i)).some(bad)).toBe(true);
      }
      expect(platformAt(seed, 127).hazard).toBe(Hazard.Gust);
      const target = platformAt(seed, 209);
      expect([platformAt(seed, 207).aim, target.right - target.left]).toEqual([2, 5]);
      for (let f = 200; f < 300; f++) { const p = platformAt(seed, f); if (p.hazard) expect([Kind.Crumble, Kind.Gap]).not.toContain(platformAt(seed, f + p.aim).kind); }
    }
  });
});

describe('boosts', () => {
  it('Espresso: a quicker run-up for 6 s, the same top speed', () => {
    const { s, p } = take(Boost.Espresso), plain = createSim(s.seed, [0], p.floor);
    plain.players[0]!.boostFloor = p.floor;
    expect([p.boost, p.boostLeft]).toEqual([Boost.Espresso, BOOST.espressoS * STEP_HZ]);
    press(s, Right, 6);
    press(plain, Right, 6);
    expect(p.vx).toBeCloseTo((plain.players[0]!.vx * (MOVE.acceleration + BOOST.espressoRun)) / MOVE.acceleration, 9);
    p.vx = 11.9;
    press(s, Right);
    expect(p.vx).toBe(MOVE.maxSpeed);
    p.vx = 0;
    for (let i = 7; i < BOOST.espressoS * STEP_HZ - 1; i++) { p.cameraY = p.y - 6; press(s, 0); }
    expect(p.boost).toBe(Boost.Espresso);
    press(s, 0);
    expect([p.boost, p.boostLeft]).toEqual([0, 0]);
  });
  it('Chimney: lifts 4 floors once, from a standstill and in flight, and never slows down', () => {
    const { s, p, floor } = take(Boost.Chimney);
    let top = p.y;
    while (p.vy > 0) { press(s, 0); top = Math.max(top, p.y); }
    expect(Math.floor((top - floorY(floor)) / TOWER.floorGap)).toBe(BOOST.chimneyFloors);
    const again = take(Boost.Chimney, { boostFloor: floor }).p;
    expect([again.floor, again.boost]).toEqual([floor, 0]);
    for (const vy of [5, 40]) {
      const { p: q } = take(Boost.Chimney, { floor: AIR, y: floorY(floor) - 1, vy });
      expect(q.vy).toBeGreaterThan(vy - 1);
      expect(q.vy).toBeLessThanOrEqual(SPRING.most);
    }
  });
  it('Feather: a slower fall for 5 s', () => {
    const { s, p } = take(Boost.Feather);
    hang(p);
    fall(s, 0, 60);
    expect(p.vy).toBe(-BOOST.featherFall);
    fall(s, 0, BOOST.featherS * STEP_HZ - 60);
    expect([p.boost, p.vy < -BOOST.featherFall]).toEqual([0, true]);
  });
  it('Charge: exactly 3 jumps one threshold higher, never above the highest jump', () => {
    const { s, p, floor } = take(Boost.Charge), x = p.x;
    for (let n = 3; n >= 0; n--) {
      Object.assign(p, { floor, lastFloor: floor, y: floorY(floor), x, vx: 10, vy: 0, buttons: 0, buffer: 0 });
      expect(p.boostLeft).toBe(n);
      press(s, Right | Jump);
      expect(p.vy).toBeCloseTo(jumpSpeed(p.vx, n > 0 ? 1 : 0) - MOVE.gravity / STEP_HZ, 9);
    }
    expect(p.boost).toBe(0);
    const best = take(Boost.Charge);
    Object.assign(best.p, { vx: 12, comboFloors: 500, comboJumps: 9, comboTicks: 100 });
    press(best.s, Right | Jump);
    expect(best.p.vy).toBeLessThanOrEqual(SPRING.most);
  });
  it('only one works at a time: the next one takes its place', () => {
    const { p } = take(Boost.Feather, { boost: Boost.Charge, boostLeft: 2 });
    expect([p.boost, p.boostLeft]).toEqual([Boost.Feather, boostTicks(Boost.Feather)]);
  });
});

describe('hazards', () => {
  it('a gap holds nobody', () => {
    const { seed, floor } = find((p) => p.kind === Kind.Gap), s = createSim(seed, [0], floor), p = s.players[0]!, gap = platformAt(seed, floor);
    expect(p.floor).toBe(floor - 1);
    Object.assign(p, { x: (gap.left + gap.right) / 2, y: floorY(floor) + 0.3, floor: AIR });
    press(s, 0, 12);
    expect(p.y).toBeLessThan(floorY(floor));
  });
  it('gust: at least 1 s of warning, 2 s of wind, only in the air', () => {
    expect(GUST_WARN).toBeGreaterThanOrEqual(STEP_HZ);
    expect(GUST_END - GUST_WARN).toBe(2 * STEP_HZ);
    const { s, p, aim } = start(Hazard.Gust);
    hang(p);
    while (p.hazardTicks < GUST_WARN) { fall(s, 0); expect(p.vx).toBe(0); }
    fall(s, 0, 30);
    expect(p.vx * aim).toBeGreaterThan(2);
    const ground = start(Hazard.Gust), x = ground.p.x;
    while (ground.p.hazardFloor !== AIR) { ground.p.cameraY = ground.p.y - 6; press(ground.s, 0); }
    expect([ground.p.x, ground.p.vx]).toEqual([x, 0]);
  });
  it('lightning: a warning, then half of the bar, once, and only on the marked platform', () => {
    expect(BOLT_WARN).toBeGreaterThanOrEqual(STEP_HZ);
    for (const on of [true, false]) {
      const { s, p, floor, seed, aim } = start(Hazard.Bolt);
      expect(boltFloor(p, seed)).toBe(floor + aim);
      const hold = on ? floor + aim : floor, plat = platformAt(seed, hold);
      Object.assign(p, { comboFloors: 6, comboJumps: 2, comboTicks: 150, hazardTicks: 0 });
      for (let i = 0; i < BOLT_END; i++) {
        Object.assign(p, { floor: hold, y: floorY(hold), x: (plat.left + plat.right) / 2 + offsetAt(plat, s.tick), vx: 0, cameraY: floorY(hold) - 6 });
        const bar = p.comboTicks;
        press(s, 0);
        if (i + 1 < BOLT_WARN || p.hazardFloor === AIR && i + 1 > BOLT_WARN) expect(p.comboTicks).toBe(bar - 1);
      }
      expect(p.hazardFloor).toBe(AIR);
      expect(p.comboTicks).toBe(on ? Math.floor((150 - BOLT_WARN) / 2) - (BOLT_END - BOLT_WARN) : 150 - BOLT_END);
      expect([p.alive, p.comboFloors]).toEqual([1, 6]);
    }
  });
});

it('a climb through all of them replays exactly and goes on after saving at any step', () => {
  const seen = new Set<string>();
  for (const seed of [1, 4, 5, 6, 7, 8]) {
    const log = new InputLog(), all: number[] = [];
    const sim = play(seed, { jitter: 1, lag: 2, reach: 5 }, 100 * STEP_HZ, (buttons) => { log.add({ tick: all.length, playerId: 0, buttons }); all.push(buttons); });
    const replay = makeReplay(sim, log);
    expect(checksum(playReplay(replay))).toBe(checksum(sim));
    expect(verifyReplay(replay)).toBe(true);
    let s = createSim(seed, [0]);
    for (const buttons of all) {
      const p = s.players[0]!;
      // Every time something is at work.
      if (p.boost || p.hazardFloor !== AIR) {
        if (p.boost) seen.add(`boost ${p.boost}`);
        if (p.hazardFloor !== AIR) seen.add(`hazard ${platformAt(seed, p.hazardFloor).hazard}`);
        s = loadSim(saveSim(s));
      }
      press(s, buttons);
    }
    expect(checksum(s)).toBe(checksum(sim));
  }
  expect([...seen].sort()).toEqual(['boost 1', 'boost 2', 'boost 3', 'boost 4', 'hazard 1', 'hazard 2']);
});
it('turning left against the wind still works', () => {
  const { s, p, aim } = start(Hazard.Gust);
  p.hazardTicks = GUST_WARN;
  hang(p);
  fall(s, aim > 0 ? Left : Right, 20);
  expect(p.vx * aim).toBeLessThan(0);
});
