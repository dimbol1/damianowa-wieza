import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { SPRING, VIEW_HEIGHT } from '../src/core/config';
import { AIR, canKick } from '../src/core/movement';
import { comboTicks, isPerks, packPerks, PERKS, PERKS_MOST, perkLevel, wallsLit } from '../src/core/perks';
import { createSim, stepSim, type SimState } from '../src/core/simulation';
import { ReplayInput } from '../src/services/replay';
import { play } from './bot';
import { GOLDEN } from './golden';

const all = packPerks({ combo: 3, run: 3, jump: 3, wall: 3, rescue: 3 });
function run(sim: SimState, buttons: number, steps: number): void {
  for (let i = 0; i < steps; i++) stepSim(sim, [{ tick: sim.tick, playerId: 0, buttons }]);
}

describe('abilities', () => {
  it('a run without them is bit for bit the same as recorded with these rules', () => {
    for (const { seed, ticks, floor, sum, inputs } of GOLDEN) {
      const sim = createSim(seed, [0]), input = new ReplayInput(inputs);
      while (sim.tick < ticks) stepSim(sim, [input.sample(sim.tick, 0)]);
      expect(sim.players[0]!.topFloor).toBe(floor);
      expect(checksum(sim)).toBe(sum);
    }
  });
  it('are kept in one number', () => {
    for (const p of PERKS) for (let level = 0; level < 4; level++) {
      const packed = packPerks({ [p]: level });
      for (const q of PERKS) expect(perkLevel(packed, q)).toBe(q === p ? level : 0);
    }
    expect(all).toBe(PERKS_MOST);
    expect([0, 1, PERKS_MOST].every(isPerks)).toBe(true);
    expect([-1, 0.5, 5 * (PERKS_MOST + 1), '3', null].some(isPerks)).toBe(false);
  });
  it('each one gives more with every level', () => {
    const reach = (perks: number) => {
      const sim = createSim(5, [0], 0, perks), p = sim.players[0]!;
      run(sim, 2, 20);
      const speed = p.vx;
      run(sim, 6, 1);
      return { speed, up: p.vy };
    };
    for (let l = 1; l < 4; l++) {
      expect(reach(packPerks({ run: l })).speed).toBeGreaterThan(reach(packPerks({ run: l - 1 })).speed);
      expect(reach(packPerks({ jump: l })).up).toBeGreaterThan(reach(packPerks({ jump: l - 1 })).up);
      expect(comboTicks(packPerks({ combo: l }))).toBeGreaterThan(comboTicks(packPerks({ combo: l - 1 })));
    }
    expect([10, 6, 2, 0].map((floors, wall) => [wallsLit(packPerks({ wall }), floors), wallsLit(packPerks({ wall }), floors - 1)])).toEqual([[true, false], [true, false], [true, false], [true, false]]);
    const p = createSim(1, [0], 0, packPerks({ wall: 3 })).players[0]!;
    p.floor = AIR; p.wallTicks = 3;
    expect(canKick(p)).toBe(true);
  });
  it('the rope helps as often as its level says, and brings the player back into the view', () => {
    for (let rescue = 0; rescue < 4; rescue++) {
      const sim = createSim(3, [0], 0, packPerks({ rescue })), p = sim.players[0]!;
      let used = 0;
      while (p.alive && sim.tick < 60 * 300) {
        const before = p.rescues;
        // Nobody plays: the camera climbs away from the player.
        run(sim, 0, 1);
        if (p.rescues > before) {
          used++;
          let top = 0;
          for (let i = 0; i < 40 && p.alive; i++) { run(sim, 0, 1); top = Math.max(top, p.y - p.cameraY); }
          expect(top).toBeGreaterThan(9);
          expect(top).toBeLessThan(VIEW_HEIGHT);
        }
      }
      expect(p.alive).toBe(0);
      expect(used).toBe(rescue);
    }
  });
  it('even with all of them no jump is faster than the picture has room for', () => {
    const sim = createSim(1, [0], 0, all), p = sim.players[0]!;
    p.comboFloors = 300; p.comboJumps = 50; p.comboTicks = 200; p.vx = 12;
    run(sim, 6, 1);
    expect(p.vy).toBeGreaterThan(40);
    expect(p.vy).toBeLessThanOrEqual(SPRING.most);
  });
  it('they make climbing easier', () => {
    const middle = (perks: number) => [1, 2, 3, 4, 5].map((s) => play(s, { jitter: 5, lag: 9, reach: 3 }, 60 * 150, undefined, perks).players[0]!.topFloor).sort((a, b) => a - b)[2]!;
    expect(middle(all)).toBeGreaterThan(middle(0) * 1.15);
  }, 60000);
});
