import { describe, expect, it } from 'vitest';
import { packPerks, isPerks, PERKS_MOST } from '../src/core/perks';
import { DRAGON, HEROES, MASTER, RECALL, recalls, withHero } from '../src/core/powers';
import { AIR, keepsPress, wingsSpent } from '../src/core/movement';
import { FixedStep } from '../src/core/fixedStep';
import { createSim, stepSim, type SimState } from '../src/core/simulation';
import { InputLog, makeReplay, verifyReplay } from '../src/services/replay';
import { Pace } from '../src/view/pace';
import { play } from './bot';

const JUMP = 4, OLD = withHero(0, 'dragon'), NEW = OLD + RECALL;
const run = (s: SimState, buttons: number, n = 1): void => { for (let i = 0; i < n; i++) stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]); };
/** Rising fast, high above everything. */
function rise(perks: number, more: object = {}): SimState {
  const s = createSim(5, [0], 0, perks);
  Object.assign(s.players[0]!, { floor: AIR, y: 9.99, x: 5, vy: 40, cameraY: -5, comboFloors: 60, comboJumps: 9, comboTicks: 180, ...more });
  return s;
}
/** Steps from a press until the wings beat, -1: never while he rises. */
function answer(perks: number): number {
  const s = rise(perks), p = s.players[0]!;
  run(s, JUMP);
  for (let i = 0; i < 60; i++) { if (p.power) return i; run(s, 0); }
  return -1;
}

describe('dragon: a press while he rises too fast', () => {
  it('waits for the wings, and in climbs from before v0.9.4 it is lost as it was', () => {
    expect(answer(OLD)).toBe(-1);
    // From 40 down to 12 j./s with gravity 40.
    expect(answer(NEW)).toBeGreaterThan(38);
    expect(answer(NEW)).toBeLessThan(46);
  });
  it('one press is one beat', () => {
    const s = rise(NEW), p = s.players[0]!;
    run(s, JUMP); run(s, 0, 60);
    expect([p.power, p.buffer]).toEqual([1, 0]);
  });
  it('without a beat left nothing is kept, and the player is told', () => {
    const s = rise(NEW, { power: 2 }), p = s.players[0]!;
    run(s, JUMP);
    expect([keepsPress(p), wingsSpent(p, s.seed, s.tick)]).toEqual([false, true]);
    run(s, 0, 12);
    expect([p.buffer, p.power]).toEqual([0, 2]);
    const fresh = rise(NEW), q = fresh.players[0]!;
    run(fresh, JUMP);
    expect([keepsPress(q), wingsSpent(q, fresh.seed, fresh.tick)]).toEqual([true, false]);
  });
  it('a press before the landing is the next jump and not told as spent', () => {
    const s = createSim(5, [0], 0, NEW), p = s.players[0]!;
    Object.assign(p, { floor: AIR, y: 0.5, vy: -8, power: 2 });
    run(s, JUMP);
    expect(wingsSpent(p, s.seed, s.tick)).toBe(false);
  });
  it('belongs to the dragon only, and to the replay', () => {
    expect(isPerks(withHero(PERKS_MOST, 'dragon') + MASTER + RECALL)).toBe(true);
    for (const h of [null, ...HEROES]) if (h !== 'dragon') expect(isPerks(withHero(0, h) + RECALL)).toBe(false);
    expect([isPerks(2 * RECALL), isPerks(2 * RECALL + OLD), recalls({ perks: OLD + MASTER })]).toEqual([false, false, false]);
    const log = new InputLog();
    let tick = 0;
    const sim = play(7, { jitter: 2, lag: 4, reach: 4 }, 60 * 60, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), withHero(packPerks({ run: 2 }), 'dragon') + RECALL), replay = makeReplay(sim, log);
    expect([replay.perks, verifyReplay(replay)]).toEqual([sim.players[0]!.perks, true]);
    expect(DRAGON.below).toBe(12);
  }, 60000);
});

describe('time after a lost refresh, 60 pictures on a screen of 120 Hz', () => {
  const R = 1000 / 120;
  it.each([[[3 * R, R / 2, R / 2]], [[3 * R, 1, R]], [[3 * R, R, R]]])('the game never runs ahead of the picture: %j', (calls) => {
    const pace = new Pace(), clock = new FixedStep();
    let now = 5000, last = 0, ahead = 0, most = 0, odd = 0;
    const feed = (gone: number): void => {
      now += gone;
      if (!pace.due('running', now, false, false)) return;
      const steps = clock.advance(pace.span, true), real = now - last;
      if (last) { ahead += pace.span - real; most = Math.max(most, Math.abs(ahead)); if (real > 12.5 && real < 20.8 && steps !== 1) odd++; }
      last = now;
    };
    for (let i = 0; i < 200; i++) feed(R);
    for (let k = 0; k < 60; k++) { calls.forEach(feed); for (let i = 0; i < 115; i++) feed(R); }
    expect([odd, most < 2], String(most)).toEqual([0, true]);
  });
  it('the picture is 4 ms behind the game and not 12', () => {
    const clock = new FixedStep();
    for (let i = 0; i < 200; i++) expect(clock.advance(2 * R, true)).toBe(1);
    expect(clock.alpha).toBeCloseTo(0.75, 1);
    const fast = new FixedStep(), seen = new Set<string>();
    for (let i = 0; i < 200; i++) { fast.advance(R, true); seen.add(fast.alpha.toFixed(1)); }
    expect(seen.size).toBeLessThanOrEqual(2);
  });
});
