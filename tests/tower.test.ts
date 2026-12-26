import { describe, expect, it } from 'vitest';
import { DEEP, BODY, ELEMENTS_FROM, HAZARD, MOVE, SCROLL, SHIFT_MOST, STEP_HZ, TOWER, ZONES } from '../src/core/config';
import { Button } from '../src/core/input';
import { AIR, scrollSpeed, stepPlayer } from '../src/core/movement';
import { resultOf } from '../src/core/combo';
import { createSim, stepSim, type PlayerState } from '../src/core/simulation';
import { Kind, moves, offsetAt, still, type Platform } from '../src/core/elements';
import { floorY, platformAt } from '../src/core/tower';
import { play } from './bot';

const { Left, Right, Jump } = Button;
const TOWERS = 1000, FLOORS = 1000;
/** So many of them go on through all layouts beyond time. */
const HIGH_TOWERS = 150, HIGH_FLOORS = 1400;

const list = (seed: number, from = 0, count = 300) => Array.from({ length: count }, (_, f) => platformAt(seed, from + f));

const steerTo = (p: PlayerState, x: number): number => {
  const ahead = p.x + p.vx * 0.15;
  return ahead < x - 0.15 ? Right : ahead > x + 0.15 ? Left : 0;
};

/**
 * Stands still at x on the lower floor and tries simple plans until one lands on `above`, the next floor that exists, or higher.
 * Boosts count as taken, so none of them helps.
 * The real rules are used; the camera is kept away, because it has its own tests.
 */
function reaches(seed: number, floor: number, above: number, from: number, tick: number): boolean {
  const next = platformAt(seed, above), here = platformAt(seed, floor);
  const base = createSim(seed, [0], floor).players[0]!, start = offsetAt(here, tick), x = from + start;
  let middle = (next.left + next.right) / 2;
  const attempt = (before: (p: PlayerState, i: number) => number | null): boolean => {
    const p: PlayerState = { ...base, x, boostFloor: floor + 50 };
    let jumped = -1;
    for (let i = 0; i < 300; i++) {
      middle = (next.left + next.right) / 2 + offsetAt(next, tick + i + 12);
      let buttons = steerTo(p, middle);
      if (jumped < 0) {
        const plan = before(p, i);
        if (plan === null) { buttons |= Jump; jumped = i; } else buttons = plan;
      }
      p.cameraY = -1000;
      stepPlayer(p, buttons, seed, tick + i);
      // A spring may carry the player even higher.
      if (p.floor > floor) return true;
      if ((jumped < 0) === (p.floor === AIR)) return false; // walked off the edge, or landed elsewhere
    }
    return false;
  };
  // First from the spot, then with a run-up: walk to some place, stop, run and jump.
  const waits = Array.from({ length: 21 }, (_, i) => i * 3);
  for (const wait of waits) for (const run of [Left, Right]) if (attempt((_p, i) => (i < wait ? run : null))) return true;
  // The place moves together with the platform.
  for (const spot of [Math.max(here.left + 0.2, Math.min(here.right - 0.2, middle - start)), here.left + 0.2, here.right - 0.2])
    for (const wait of waits) {
      let from = -1;
      if (attempt((p, i) => {
        if (from < 0 && Math.abs(p.x - spot - offsetAt(here, tick + i)) < 0.3 && Math.abs(p.vx) < 1) from = i;
        if (from < 0) return steerTo(p, spot + offsetAt(here, tick + i));
        return i - from < wait ? (middle > spot ? Right : Left) : null;
      })) return true;
    }
  return false;
}

describe('generator', () => {
  it('gives the same tower for a seed in any order of asking, and another for another seed', () => {
    const up = list(5);
    list(6);
    const down = Array.from({ length: 300 }, (_, i) => platformAt(5, 299 - i)).reverse();
    expect(down).toEqual(up);
    expect(list(6)).not.toEqual(up);
  });

  it(`every next floor can be reached in ${TOWERS} towers of ${FLOORS} floors, and in ${HIGH_TOWERS} up to ${HIGH_FLOORS}`, () => {
    // Only the shapes of two neighbouring floors matter, so every different pair is played once.
    // Moving ones start at one of many moments, so there the shape counts and the moment is taken as it comes.
    const checked = new Set<number>(), special = new Set<number>();
    const code = (p: Platform) => ((p.left * 2 * (2 * TOWER.width + 1) + p.right * 2) * 5 + p.kind) * 7 + Math.round((p.hi - p.lo) * 0.99);
    for (let n = 0; n < TOWERS; n++) {
      const seed = Math.imul(n + 1, 0x9e3779b1) >>> 0;
      let prev = platformAt(seed, 0), last = 0;
      for (let f = 1; f <= (n < HIGH_TOWERS ? HIGH_FLOORS : FLOORS); f++) {
        const next = platformAt(seed, f);
        if (next.left < 0 || next.right > TOWER.width || next.right - next.left < 2.5) throw new Error(`bad floor ${seed}/${f}`);
        if (f < ELEMENTS_FROM && ((next.kind && next.kind !== Kind.Gap) || moves(next))) throw new Error(`element too low ${seed}/${f}`);
        // Nobody can land in a gap: the way goes past it, from a wide platform.
        if (next.kind === Kind.Gap) {
          if (last !== f - 1) throw new Error(`two gaps in a row ${seed}/${f}`);
          if (prev.right - prev.left < HAZARD.gapBefore) throw new Error(`narrow before a gap ${seed}/${f}`);
          for (const near of [prev, platformAt(seed, f + 1)]) if (moves(near) || near.kind === Kind.Crumble) throw new Error(`restless beside a gap ${seed}/${f}`);
          continue;
        }
        // A floor from wall to wall is near everything.
        const whole = [prev, next].some((p) => p.right - p.left === TOWER.width), between = whole ? 0 : Math.abs((next.left + next.right - prev.left - prev.right) / 2);
        if (between + Math.max(-next.lo, next.hi) + Math.max(-prev.lo, prev.hi) > SHIFT_MOST) throw new Error(`too far apart ${seed}/${f}`);
        if (next.left + next.lo < 0 || next.right + next.hi > TOWER.width) throw new Error(`leaves the tower ${seed}/${f}`);
        const key = (code(prev) * 1e6 + code(next)) * 2 + (f - last - 1);
        if (!checked.has(key)) {
          checked.add(key);
          const min = Math.max(BODY.half, prev.left), max = Math.min(TOWER.width - BODY.half, prev.right);
          for (const x of [min, (min + max) / 2, max])
            if (!reaches(seed, last, f, x, n * 7)) throw new Error(`floor ${f} of tower ${seed} cannot be reached from x = ${x}`);
          if (prev.kind || next.kind || moves(prev) || moves(next)) special.add(key);
        }
        prev = next;
        last = f;
      }
    }
    expect(checked.size).toBeGreaterThan(500);
    expect(special.size).toBeGreaterThan(5000);
  }, 300_000);

  it('gets harder with height, in waves, with a rest at every new zone', () => {
    const average = (from: number, to: number) => {
      let sum = 0, n = 0;
      for (let seed = 1; seed <= 200; seed++)
        for (let f = from; f < to; f++) { const p = platformAt(seed, f); sum += p.right - p.left; n++; }
      return sum / n;
    };
    expect(average(26, 50)).toBeGreaterThan(average(326, 350) + 1);
    expect(average(326, 350)).toBeGreaterThan(average(926, 950));
    // Zones with a rhythm keep it. Only beyond time a wave gets narrower towards its end.
    expect(average(926, 934)).toBeGreaterThan(average(942, 950) + 0.1);
    for (const zone of ZONES) {
      expect(platformAt(3, zone)).toEqual(still(0, TOWER.width));
      if (zone > 0) expect(average(zone + 1, zone + 6)).toBe(7);
    }
  });
});

describe('climbing camera', () => {
  it('waits on the first floors, then climbs by itself and ends the run of a player who stands still', () => {
    const low = createSim(1, [0], 0), high = createSim(1, [0], 10);
    for (const s of [low, high]) for (let i = 0; i < 20 * STEP_HZ; i++) stepSim(s, []);
    expect([low.players[0]!.alive, high.players[0]!.alive]).toEqual([1, 0]);
    for (let i = 0; i < 30 * STEP_HZ; i++) stepSim(low, []);
    expect(low.players[0]!.alive).toBe(0);
  });
  it('speeds up with height and slows down at the start of a zone', () => {
    expect(scrollSpeed(100)).toBeGreaterThan(scrollSpeed(20));
    expect(scrollSpeed(800)).toBeGreaterThan(scrollSpeed(400));
    for (let f = 0; f < DEEP.from; f++) expect(scrollSpeed(f)).toBeLessThanOrEqual(SCROLL.start + SCROLL.gain);
    // Above it nothing holds it back, so even the best climb ends.
    expect(scrollSpeed(12000)).toBeGreaterThan(MOVE.maxSpeed + 6);
    for (const zone of ZONES.slice(1)) expect(scrollSpeed(zone)).toBeLessThan(scrollSpeed(zone - 1) * 0.6);
  });
  it('a start from any floor stands on that floor', () => {
    for (const floor of [1, 37, 120, 912]) {
      const s = createSim(8, [0], floor), p = s.players[0]!;
      stepSim(s, []);
      expect([p.floor, p.y, p.topFloor, p.alive]).toEqual([floor, floorY(floor), floor, 1]);
    }
  });
});

it('a simulated average player sees the second zone, a careful one climbs much higher', () => {
  const floors = (skill: Parameters<typeof play>[1]) =>
    Array.from({ length: 9 }, (_, i) => resultOf(play(i * 77 + 1, skill, 90 * STEP_HZ).players[0]!).floor).sort((a, b) => a - b)[4]!;
  const casual = floors({ jitter: 5, lag: 9, reach: 3 });
  expect(casual).toBeGreaterThan(50);
  expect(floors({ jitter: 1, lag: 2, reach: 5 })).toBeGreaterThan(casual);
}, 120_000);
