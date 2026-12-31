import { describe, expect, it } from 'vitest';
import { comboTier, resultOf } from '../src/core/combo';
import { COMBO, POINTS_PER_FLOOR } from '../src/core/config';
import { offsetAt } from '../src/core/elements';
import { AIR } from '../src/core/movement';
import { comboTicks, packPerks } from '../src/core/perks';
import { withHero, type HeroId } from '../src/core/powers';
import { createSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { RunStats } from '../src/meta/stats';
import { InputLog, makeReplay, verifyReplay } from '../src/services/replay';
import { play } from './bot';

const step = (s: SimState, buttons = 0): void => stepSim(s, [{ tick: s.tick, playerId: 0, buttons }]);
/** In the middle of a combo, just before the lower edge catches the climber. */
function falling(perks: number, more: Partial<PlayerState> = {}): { s: SimState; p: PlayerState } {
  const s = createSim(5, [0], 60, perks), p = s.players[0]!;
  Object.assign(p, { floor: AIR, lastFloor: 60, cameraY: 113, y: 111.7, vy: -5, comboFloors: 30, comboJumps: 8, comboTicks: 150, ...more });
  return { s, p };
}
/** Comes down on this floor. */
function land(s: SimState, floor: number): void {
  const p = s.players[0]!, f = platformAt(s.seed, floor);
  Object.assign(p, { floor: AIR, x: (f.left + f.right) / 2 + offsetAt(f, s.tick), vx: 0, y: floorY(floor) + 0.02, vy: -3 });
  for (let i = 0; i < 5 && p.floor === AIR; i++) step(s);
}
const ROPE = packPerks({ rescue: 1 });

describe('a rescue', () => {
  it.each([['Second Chance again', packPerks({ rescue: 2 }), 0, null], ['CTRL+Z', 0, 1, null], ['Second Chance again, golem', ROPE, 0, 'golem'], ['CTRL+Z, golem', 0, 1, 'golem'], ['CTRL+Z, golem after a stumble', 0, 1, 'golem']] as [string, number, number, HeroId | null][])('%s ends the combo: the points stay, the landing begins nothing, the next jump does', (name, perks, undo, hero) => {
    const { s, p } = falling(withHero(perks, hero), { undo, rescues: name.includes('again') ? 1 : 0, power: name.endsWith('stumble') ? 1 : 0 }), before = resultOf(p);
    step(s);
    expect([p.alive, p.floor, p.comboFloors, p.comboJumps, p.comboTicks, p.power]).toEqual([1, AIR, 0, 0, 0, 0]);
    expect([p.bonus, p.bestCombo, resultOf(p)]).toEqual([900, 30, before]);
    // Far above the last floor he stood on.
    p.cameraY = floorY(66);
    land(s, 70);
    expect([p.lastFloor, p.comboFloors, p.comboJumps, p.comboTicks]).toEqual([p.floor, 0, 0, 0]);
    expect(p.floor).toBe(70);
    const from = p.floor;
    land(s, 73);
    expect(p.floor - from).toBeGreaterThanOrEqual(COMBO.minFloors);
    expect([p.comboFloors, p.comboJumps]).toEqual([p.floor - from, 1]);
  });
  it.each([[null, ROPE], ['golem', 0], ['paper', 0], ['owl', 0], ['dragon', 0]] as [HeroId | null, number][])('the first Second Chance keeps the combo, the second does not (%s)', (hero, perks) => {
    const { s, p } = falling(withHero(perks || ROPE, hero), { comboTicks: 5 }), before = resultOf(p), full = comboTicks(p.perks);
    step(s);
    expect([p.alive, p.rescues, p.comboFloors, p.comboJumps, p.comboTicks, p.bonus]).toEqual([1, 1, 30, 8, full, 0]);
    expect(resultOf(p)).toEqual(before);
    // The throw adds nothing, but there is a full bar for the next jump, and it goes on from there.
    p.cameraY = floorY(66);
    land(s, 70);
    expect([p.floor, p.comboFloors, p.comboJumps, p.comboTicks]).toEqual([70, 30, 8, full]);
    land(s, 73);
    expect([p.comboFloors, p.comboJumps]).toEqual([33, 9]);
    if (hero === null) return;
    Object.assign(p, { floor: AIR, y: p.cameraY - 2, vy: -5 });
    step(s);
    expect([p.alive, p.rescues, p.comboFloors, p.bonus]).toEqual([1, 2, 0, 33 * 33]);
  });
  it('without a combo it costs nothing, and too short a one gives nothing', () => {
    for (const [comboFloors, comboJumps] of [[0, 0], [4, 1]]) {
      const { s, p } = falling(packPerks({ rescue: 2 }), { rescues: 1, comboFloors, comboJumps, comboTicks: comboFloors ? 90 : 0 });
      step(s);
      expect([p.alive, p.bonus, p.comboFloors, comboTier(p.comboFloors)]).toEqual([1, 0, 0, 0]);
      expect(resultOf(p).score).toBe(p.topFloor * POINTS_PER_FLOOR);
    }
  });
  it('a press remembered from an edge does not turn the throw into a usual jump', () => {
    const { s, p } = falling(ROPE, { coyote: 8 });
    step(s);
    const up = p.vy;
    step(s, 4);
    expect([p.coyote, p.vy < up, p.vy > up - 1]).toEqual([0, true, true]);
  });
  it('missions do not take the throw for a jump', () => {
    for (const [perks, undo] of [[ROPE, 0], [0, 1]] as const) {
      const { s, p } = falling(perks, { undo }), stats = new RunStats(s.seed, p);
      for (let i = 0; i < 200 && (i < 5 || p.floor === AIR); i++) { step(s); stats.step(p); }
      expect([p.floor === AIR, stats.jumps, stats.high]).toEqual([false, 0, 0]);
    }
  });
  it('whole climbs with rescues give the same result when they are played again', () => {
    let saved = 0;
    for (const hero of [null, 'golem', 'dragon'] as const) for (const seed of [1, 2]) {
      const log = new InputLog();
      let tick = 0;
      const sim = play(seed, { jitter: 5, lag: 9, reach: 3 }, 60 * 120, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), withHero(packPerks({ rescue: 3, jump: 2 }), hero));
      saved += sim.players[0]!.rescues;
      expect(verifyReplay(makeReplay(sim, log))).toBe(true);
    }
    expect(saved).toBeGreaterThan(5);
  }, 60000);
});
