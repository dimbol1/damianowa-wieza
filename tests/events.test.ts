import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { BODY, BOOST, COMBO, HAZARD, MOVE, SPRING, STEP_HZ, TOWER, VIEW_HEIGHT, ZONES } from '../src/core/config';
import { Kind, moves, offsetAt, type Platform } from '../src/core/elements';
import { BOLT_END, BOLT_WARN, Boost, boltFloor, boostTicks, eventZone, FROST, GUST_END, GUST_WARN, Hazard, HOLE_END, HOLE_WARN, holeX, holeY, isFrozen, METEOR_END, METEOR_WARN, meteorX, meteorY } from '../src/core/events';
import { Button } from '../src/core/input';
import { AIR, jumpSpeed } from '../src/core/movement';
import { DRAGON, withHero, type HeroId } from '../src/core/powers';
import { createSim, loadSim, saveSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { InputLog, makeReplay, playReplay, verifyReplay } from '../src/services/replay';
import { play } from './bot';

const { Left, Right, Jump } = Button;
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);
const press = (s: SimState, buttons: number, steps = 1): void => { for (let i = 0; i < steps; i++) stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]); };
function find(want: (p: Platform, floor: number) => boolean, from = 0, to = 900): { seed: number; floor: number } {
  for (const seed of SEEDS) for (let floor = from; floor < to; floor++) if (want(platformAt(seed, floor), floor)) return { seed, floor };
  throw new Error('no such platform');
}
/** Stands on a floor with this boost, next to it, and takes one step. */
function take(boost: number, before: Partial<PlayerState> = {}, hero: HeroId | null = null): { s: SimState; p: PlayerState; floor: number } {
  const { seed, floor } = find((p) => p.boost === boost && !moves(p)), s = createSim(seed, [0], floor, withHero(0, hero)), p = s.players[0]!, plat = platformAt(seed, floor);
  Object.assign(p, { x: plat.left + plat.boostX, ...before });
  press(s, before.buttons ?? 0);
  return { s, p, floor };
}
/** Lands for the first time on a floor where a hazard starts. */
function start(hazard: number, hero: HeroId | null = null): { s: SimState; p: PlayerState; floor: number; seed: number; aim: number } {
  const { seed, floor } = find((p) => p.hazard === hazard && p.kind !== Kind.Gap && p.kind !== Kind.Crumble && !moves(p)), s = createSim(seed, [0], floor, withHero(0, hero)), p = s.players[0]!;
  Object.assign(p, { y: floorY(floor) + 0.2, floor: AIR, topFloor: floor - 1, lastFloor: floor - 1, boostFloor: floor + 20 });
  while (p.floor === AIR) press(s, 0);
  expect([p.floor, p.hazardFloor]).toEqual([floor, floor]);
  return { s, p, floor, seed, aim: platformAt(seed, floor).aim };
}
/** Hangs below the lowest floor, away from the walls, so only the air counts. */
const hang = (p: PlayerState): void => void Object.assign(p, { floor: AIR, x: TOWER.width / 2, y: -10, vx: 0, vy: 0 });
/** Falls without the camera, which would end the run. */
const fall = (s: SimState, buttons: number, steps = 1): void => { for (let i = 0; i < steps; i++) { const p = s.players[0]!; p.cameraY = p.y - 13; p.cameraV = 0; press(s, buttons); } };

describe('rhythm of the zones', () => {
  const middle = (p: Platform): number => (p.left + p.right) / 2, width = (p: Platform): number => p.right - p.left;
  it('street: even widths and small steps', () => {
    for (const seed of SEEDS) for (let f = 2; f < 50; f++) {
      if (f === 25 || f === 26) continue;
      const a = platformAt(seed, f - 1), b = platformAt(seed, f);
      expect(width(b)).toBe(5.5);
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
    for (const seed of SEEDS) for (let f = 127; f < 145; f++) expect((middle(platformAt(seed, f)) - TOWER.width / 2) * (middle(platformAt(seed, f - 1)) - TOWER.width / 2)).toBeLessThan(0);
  });
  it('storm: three narrow ones, then a wide one', () => {
    for (const seed of SEEDS) for (let f = 206; f < 225; f++) if ((f - 206) % 4 === 3) expect(width(platformAt(seed, f))).toBe(5); else expect(width(platformAt(seed, f))).toBeLessThanOrEqual(3.5);
  });
  it('aurora: one gentle wave that turns only at the walls', () => {
    for (const seed of SEEDS) for (let f = 327; f + 1 < 350; f++) {
      const [a, b, c] = [f - 1, f, f + 1].map((i) => middle(platformAt(seed, i))) as [number, number, number];
      expect(Math.abs(b - a)).toBeLessThanOrEqual(2.25);
      if ((b - a) * (c - b) < 0) expect(Math.abs(b - TOWER.width / 2)).toBeGreaterThan(1.5);
    }
  });
  it('orbit: a column of four, then a row of five in one beat', () => {
    const beats = new Set<string>();
    for (const seed of SEEDS) for (let f = 456; f < 474; f++) {
      const p = platformAt(seed, f), step = (f - 456) % 9;
      expect(moves(p)).toBe(step >= 4);
      if (moves(p)) beats.add(`${p.period}/${p.phase}`);
      if (step > 0 && step < 4) expect(Math.abs(middle(p) - middle(platformAt(seed, f - 1)))).toBeLessThanOrEqual(1.5);
    }
    expect(beats.size).toBe(1);
  });
  it('nebula: pairs on both sides, and missing floors only between them', () => {
    for (const seed of SEEDS) {
      let side = 0, count = 0, gaps = 0;
      for (let f = 676; f < 700; f++) {
        const p = platformAt(seed, f), now = Math.sign(middle(p) - TOWER.width / 2);
        if (p.kind === Kind.Gap) { expect(count).toBe(2); gaps++; continue; }
        if (now !== side) { if (side) expect(count).toBe(2); side = now; count = 0; }
        count++;
      }
      expect(gaps).toBeLessThan(6);
    }
  });
});

describe('places of boosts and hazards', () => {
  it('one boost in about 25 floors, each zone its own, none below floor 25', () => {
    for (const seed of SEEDS) {
      const found = Array.from({ length: 1400 }, (_, f) => f).filter((f) => platformAt(seed, f).boost);
      expect(found[0]).toBeGreaterThan(25);
      expect(found.length).toBeGreaterThanOrEqual(50);
      expect(found.length).toBeLessThanOrEqual(55);
      for (const f of found) {
        const p = platformAt(seed, f);
        expect(p.boost).toBe(eventZone(f) + 1);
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
      for (const zone of ZONES.slice(1)) {
        for (let f = zone; f < zone + HAZARD.quietFloors; f++) expect(bad(platformAt(seed, f))).toBe(false);
        // A bug needs a platform with room to jump, so it may have to wait a little.
        expect(Array.from({ length: zone === 1500 ? 25 : 4 }, (_, i) => platformAt(seed, zone + HAZARD.quietFloors + i)).some(bad)).toBe(true);
      }
      expect(platformAt(seed, 127).hazard).toBe(Hazard.Gust);
      const target = platformAt(seed, 209);
      expect([platformAt(seed, 207).aim, target.right - target.left]).toEqual([2, 5]);
      for (let f = 200; f < 1400; f++) { const p = platformAt(seed, f); if (p.hazard === Hazard.Bolt) expect([Kind.Crumble, Kind.Gap]).not.toContain(platformAt(seed, f + p.aim).kind); }
    }
  });
  it('every zone has its own hazard, and beyond time every hundred floors borrows from another earlier zone', () => {
    const own = [0, 0, Hazard.Gust, Hazard.Bolt, Hazard.Frost, Hazard.Meteor, Hazard.Hole], seen = Array.from({ length: 7 }, () => new Set<number>());
    for (const seed of SEEDS) for (let f = 0; f < 1500; f++) { const { hazard, kind, boost } = platformAt(seed, f); if (!hazard) continue; seen[eventZone(f)]!.add(hazard); if (hazard === Hazard.Frost) expect([kind, boost]).toEqual([Kind.Plain, 0]); }
    expect(seen.map((s) => [...s])).toEqual(own.map((h) => (h ? [h] : [])));
    const hundreds = Array.from({ length: 6 }, (_, i) => eventZone(900 + 100 * i));
    expect(new Set(hundreds.slice(0, 5)).size).toBe(5);
    for (let i = 1; i < 6; i++) expect(hundreds[i]).not.toBe(hundreds[i - 1]);
    // The next time the same layout comes with something else.
    expect(hundreds[0]).not.toBe(hundreds[5]);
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
  it('Glow: the combo bar stands still for 4 s, also with the clock of the owl', () => {
    for (const hero of [null, 'owl'] as const) {
      const { s, p } = take(Boost.Glow, {}, hero);
      Object.assign(p, { comboFloors: 6, comboJumps: 2, comboTicks: 100 });
      hang(p);
      fall(s, 0, BOOST.glowS * STEP_HZ - 1);
      expect([p.boost, p.comboTicks]).toEqual([Boost.Glow, 100]);
      fall(s, 0, 10);
      expect([p.boost, p.comboTicks]).toEqual([0, hero ? 95 : 90]);
    }
  });
  it('Magnet: catches the feet beside an edge for 6 s and holds them there', () => {
    const { seed, floor } = find((p) => p.kind === Kind.Plain && !moves(p) && p.left >= 2 && p.right <= 8 && !p.boost && !p.hazard);
    const plat = platformAt(seed, floor);
    for (const side of [-1, 1]) for (const [beside, boost, caught] of [[0.6, Boost.Magnet, true], [0.6, 0, false], [0.8, Boost.Magnet, false]] as const) {
      const s = createSim(seed, [0], floor), p = s.players[0]!, edge = side < 0 ? plat.left : plat.right;
      Object.assign(p, { x: edge + side * (BODY.half + beside), y: floorY(floor) + 0.1, floor: AIR, vx: side * 0.5, boost, boostLeft: boost ? boostTicks(boost) : 0, boostFloor: floor + 9 });
      fall(s, 0, 10);
      expect(p.floor === floor).toBe(caught);
      if (caught) { fall(s, 0, BOOST.magnetS * STEP_HZ); expect([p.floor, p.boost]).toEqual([floor, 0]); }
    }
  });
  describe('Stardust', () => {
    const high = (hero: HeroId | null = null, more: Partial<PlayerState> = {}): { s: SimState; p: PlayerState } => {
      const { s, p } = take(Boost.Dust, {}, hero);
      hang(p);
      Object.assign(p, { vy: -5, ...more });
      return { s, p };
    };
    it('gives exactly one more jump in the air, and waits for it on the ground', () => {
      const ground = take(Boost.Dust);
      press(ground.s, Jump);
      expect([ground.p.floor, ground.p.boost]).toEqual([AIR, Boost.Dust]);
      const { s, p } = high();
      fall(s, Jump);
      expect([p.boost, p.vy]).toEqual([0, BOOST.dustJump - MOVE.gravity / STEP_HZ]);
      fall(s, 0, 40);
      const before = p.vy;
      fall(s, Jump);
      expect(p.vy).toBeLessThan(before);
    });
    it('does not waste itself while rising fast', () => {
      const { s, p } = high(null, { vy: 25 });
      fall(s, Jump);
      expect([p.boost, p.vy]).toEqual([Boost.Dust, 25 - MOVE.gravity / STEP_HZ]);
    });
    it('the wings of the dragon and a lit wall go first', () => {
      const { s, p } = high('dragon');
      fall(s, Jump);
      expect([p.power, p.boost, p.vy]).toEqual([1, Boost.Dust, DRAGON.beat - MOVE.gravity / STEP_HZ]);
      fall(s, 0, 30);
      fall(s, Jump);
      expect([p.power, p.boost]).toEqual([1, 0]);
      const wall = high(null, { wallTicks: 5, vx: 8, comboFloors: COMBO.tiers[0], comboJumps: 3, comboTicks: 90 });
      fall(wall.s, Jump);
      expect([wall.p.kicked, wall.p.boost]).toEqual([1, Boost.Dust]);
    });
    it('a tap just before the landing is still the next jump', () => {
      for (const hero of [null, 'dragon'] as const) {
        const { s, p, floor } = take(Boost.Dust, {}, hero);
        Object.assign(p, { y: floorY(floor) + 0.4, floor: AIR, vy: -8 });
        press(s, Jump);
        expect([p.vy < 0, p.power]).toEqual([true, 0]);
        press(s, 0, 6);
        expect([p.vy > 0, p.boost, p.power]).toEqual([true, Boost.Dust, 0]);
      }
    });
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
  it('frost: a marked platform turns into ice after 0.6 s of standing, melts elsewhere, and the golem does not mind', () => {
    const slide = (hero: HeroId | null, wait: number): number => {
      const { s, p, seed, floor } = start(Hazard.Frost, hero), plat = platformAt(seed, floor);
      for (let i = 0; i < wait; i++) { p.cameraY = p.y - 6; press(s, 0); }
      expect(isFrozen(p, seed, floor)).toBe(wait >= FROST);
      Object.assign(p, { x: plat.left, vx: 3 });
      press(s, 0, 8);
      return p.vx;
    };
    expect(FROST).toBe(Math.round(0.6 * STEP_HZ));
    expect(slide(null, FROST)).toBeGreaterThan(2.5);
    expect(slide(null, FROST - 9)).toBeLessThan(0.4);
    expect(slide('golem', FROST)).toBeLessThan(0.4);
    const { s, p, seed, floor } = start(Hazard.Frost);
    press(s, 0, FROST);
    expect(isFrozen(p, seed, floor)).toBe(true);
    // In the air the time stands still. After a landing elsewhere it is forgotten.
    const plat = platformAt(seed, floor + 1);
    Object.assign(p, { y: floorY(floor + 1) + 0.2, floor: AIR, vy: 0, x: (plat.left + plat.right) / 2 + offsetAt(plat, s.tick + 5) });
    press(s, 0, 2);
    expect(isFrozen(p, seed, floor)).toBe(true);
    press(s, 0, 8);
    expect([p.floor, isFrozen(p, seed, floor)]).toEqual([floor + 1, false]);
  });
  it('the sign of the frost is in the view for at least 1 s before anybody can slip', () => {
    let least = 1e9, met = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const since = new Map<number, number>(), inputs: number[] = [];
      play(seed, { jitter: 1, lag: 2, reach: 5 }, 40 * STEP_HZ, (b) => inputs.push(b), 0, 306);
      const s = createSim(seed, [0], 306), p = s.players[0]!;
      for (const b of inputs) {
        press(s, b);
        for (let f = Math.max(0, p.topFloor - 2); floorY(f) < p.cameraY + VIEW_HEIGHT; f++) if (!since.has(f)) since.set(f, s.tick);
        if (p.floor !== AIR && p.floor > 312 && p.hazardFloor === p.floor && p.hazardTicks === 1 && eventZone(p.floor) === 4) { least = Math.min(least, s.tick - since.get(p.floor)! + FROST - 1); met++; }
      }
    }
    expect(met).toBeGreaterThan(50);
    expect(least).toBeGreaterThanOrEqual(STEP_HZ);
  }, 60_000);
  it('meteor: at least 1 s of warning, then it stops whoever rises through it and nobody else', () => {
    expect(METEOR_WARN).toBeGreaterThanOrEqual(STEP_HZ);
    const run = (before: Partial<PlayerState>, off = 0): PlayerState => {
      const { s, p, floor, aim } = start(Hazard.Meteor), k = 0.5;
      p.hazardTicks = METEOR_WARN + Math.round(k * (METEOR_END - METEOR_WARN)) - 1;
      Object.assign(p, { floor: AIR, x: meteorX(aim, k) + off, y: meteorY(floor, k) - 0.6, vx: 0, boostFloor: floor + 50, ...before });
      fall(s, 0);
      return p;
    };
    const hit = run({ vy: 20 });
    expect([hit.vy, hit.hazardFloor, hit.alive]).toEqual([0, AIR, 1]);
    expect(run({ vy: 20 }, 1.6).vy).toBeGreaterThan(19);
    expect(run({ vy: -5 }).vy).toBeLessThan(-5);
    const early = start(Hazard.Meteor);
    for (let i = 0; i < METEOR_WARN - 1; i++) {
      Object.assign(early.p, { floor: AIR, x: meteorX(early.aim, 0.2), y: meteorY(early.floor, 0.2) - 0.6, vy: 20 });
      fall(early.s, 0);
      expect(early.p.vy).toBeGreaterThan(19);
    }
  });
  it('black hole: at least 1 s of warning, pulls sideways only in the air and only near it', () => {
    expect(HOLE_WARN).toBeGreaterThanOrEqual(STEP_HZ);
    for (const [at, pulls] of [[0.5, true], [HAZARD.holeReach + 1, false]] as const) {
      const { s, p, floor, aim } = start(Hazard.Hole);
      for (let i = 0; i < HOLE_END; i++) {
        if (p.hazardFloor === AIR) break;
        const warns = p.hazardTicks < HOLE_WARN;
        Object.assign(p, { floor: AIR, x: TOWER.width / 2, y: holeY(floor) + at, vx: 0, vy: 0, boostFloor: floor + 50 });
        fall(s, 0);
        if (warns || !pulls) expect(p.vx).toBe(0); else expect(p.vx * aim).toBeGreaterThan(0);
        expect(p.vy).toBeCloseTo(-MOVE.gravity / STEP_HZ, 9);
      }
      expect([p.hazardFloor, p.alive]).toEqual([AIR, 1]);
      expect(Math.abs(holeX(aim) - TOWER.width / 2)).toBe(HAZARD.holeOff);
    }
    const ground = start(Hazard.Hole), x = ground.p.x;
    press(ground.s, 0, HOLE_WARN + 30);
    expect([ground.p.x, ground.p.vx]).toEqual([x, 0]);
  });
});

it('a climb through all of them replays exactly and goes on after saving at any step', () => {
  const seen = new Set<string>();
  for (const [seed, from] of [[1, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [1, 300], [2, 300], [1, 450], [2, 450], [3, 650], [4, 650], [5, 650], [6, 650]] as const) {
    const log = new InputLog(), all: number[] = [];
    const sim = play(seed, { jitter: 1, lag: 2, reach: 5 }, 100 * STEP_HZ, (buttons) => { log.add({ tick: all.length, playerId: 0, buttons }); all.push(buttons); }, 0, from);
    // Only climbs from the bottom have a replay.
    if (from === 0) {
      const replay = makeReplay(sim, log);
      expect(checksum(playReplay(replay))).toBe(checksum(sim));
      expect(verifyReplay(replay)).toBe(true);
    }
    let s = createSim(seed, [0], from);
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
  expect([...seen].sort()).toEqual(['boost 1', 'boost 2', 'boost 3', 'boost 4', 'boost 5', 'boost 6', 'boost 7', 'hazard 1', 'hazard 2', 'hazard 3', 'hazard 4', 'hazard 5']);
}, 60_000);
it('turning left against the wind still works', () => {
  const { s, p, aim } = start(Hazard.Gust);
  p.hazardTicks = GUST_WARN;
  hang(p);
  fall(s, aim > 0 ? Left : Right, 20);
  expect(p.vx * aim).toBeLessThan(0);
});
