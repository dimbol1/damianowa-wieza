import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { CRUMBLE, ICE, MOVE, STEP_HZ, TOWER } from '../src/core/config';
import { Kind } from '../src/core/elements';
import { AIR } from '../src/core/movement';
import { comboTicks, isPerks, packPerks, perkLevel, PERKS, PERKS_MOST } from '../src/core/perks';
import { DRAGON, heroOf, HEROES, OWL, PAPER, withHero, type HeroId } from '../src/core/powers';
import { createSim, stepSim, type SimState } from '../src/core/simulation';
import { floorY, platformAt } from '../src/core/tower';
import { InputLog, makeReplay, playReplay, verifyReplay } from '../src/services/replay';
import { play } from './bot';

const [LEFT, RIGHT, JUMP] = [1, 2, 4];
const start = (hero: HeroId | null, floor = 0, seed = 5): SimState => createSim(seed, [0], floor, withHero(0, hero));
function run(sim: SimState, buttons: number, steps = 1): void { for (let i = 0; i < steps; i++) stepSim(sim, [{ tick: sim.tick, playerId: 0, buttons }]); }
/** Somewhere high in the air above nothing: only the flight counts. */
function fly(hero: HeroId | null, vx = 0, vy = 0): SimState {
  const sim = start(hero), p = sim.players[0]!;
  Object.assign(p, { floor: AIR, y: 9.99, x: 5, vx, vy, cameraY: -5 });
  return sim;
}
const floorOf = (kind: number, seed = 5): number => { for (let f = 120; ; f++) if (platformAt(seed, f).kind === kind) return f; };

describe('characters', () => {
  it('are kept in one number with the levels of the abilities', () => {
    for (const hero of [null, ...HEROES]) for (const levels of [0, 1, PERKS_MOST]) {
      const packed = withHero(levels, hero);
      expect(heroOf(packed)).toBe(hero);
      expect(isPerks(packed)).toBe(true);
      for (const p of PERKS) expect(perkLevel(packed, p)).toBe(perkLevel(levels, p));
    }
  });

  it('paper: glides with a held jump, turns quicker, and may jump a moment after the edge', () => {
    const speed = (hero: HeroId | null, held: number) => { const s = fly(hero, 0, -20); s.players[0]!.y = 1000.9; run(s, held); return s.players[0]!.vy; };
    expect(speed('paper', JUMP)).toBe(-PAPER.glide);
    expect(speed('paper', 0)).toBeLessThan(-20);
    expect(speed(null, JUMP)).toBeLessThan(-20);
    const turned = (hero: HeroId | null) => { const s = fly(hero, 10, 5); run(s, LEFT, 6); return s.players[0]!.vx; };
    expect(turned('paper')).toBeLessThan(turned(null) - 1);
    const late = (hero: HeroId | null) => {
      const s = start(hero, 30), p = s.players[0]!;
      p.x = platformAt(5, 30).right + 0.4; p.vx = 0;
      run(s, 0, 11);
      run(s, JUMP);
      return p.vy > 0;
    };
    expect([late('paper'), late(null)]).toEqual([true, false]);
  });

  it('golem: nothing crumbles, ice does not slip, walls keep the speed, one stumble in a combo is forgiven', () => {
    const f = floorOf(Kind.Crumble), stands = (hero: HeroId | null) => {
      const s = start(hero, f), p = s.players[0]!;
      Object.assign(p, { floor: AIR, y: floorY(f) + 0.05, vy: -1, crackFloor: -1, cameraY: floorY(f) - 6 });
      run(s, 0, CRUMBLE.holdS * STEP_HZ + 5);
      return p.floor === f;
    };
    expect([stands('golem'), stands(null)]).toEqual([true, false]);
    const ice = floorOf(Kind.Ice), slowed = (hero: HeroId | null) => { const s = start(hero, ice), p = s.players[0]!; p.vx = 4; run(s, 0); return (4 - p.vx) * STEP_HZ; };
    expect(slowed('golem')).toBeCloseTo(MOVE.groundBrake);
    expect(slowed(null)).toBeCloseTo(ICE.brake);
    const wall = (hero: HeroId | null) => { const s = fly(hero, 12, 5); s.players[0]!.x = TOWER.width - 0.4; run(s, RIGHT); return s.players[0]!.vx; };
    expect(wall('golem')).toBeCloseTo(-12);
    expect(wall(null)).toBeCloseTo(-12 * MOVE.wallKeep);
    const s = start('golem'), p = s.players[0]!, stumble = () => { Object.assign(p, { floor: AIR, y: p.lastFloor * TOWER.floorGap + 0.02, vy: -1 }); run(s, 0); };
    Object.assign(p, { comboFloors: 12, comboJumps: 4, comboTicks: 100 });
    stumble();
    expect(p.comboFloors).toBe(12);
    stumble();
    expect([p.comboFloors, p.bonus, p.power]).toEqual([0, 144, 0]);
  });

  it('owl: the bar runs slower in the air, a standing jump takes two floors, a fall is turned back every 150 floors', () => {
    const bar = (hero: HeroId | null) => { const s = fly(hero, 0, 15), p = s.players[0]!; Object.assign(p, { comboFloors: 9, comboJumps: 3, comboTicks: 90 }); run(s, 0, 20); return p.comboTicks; };
    expect([bar('owl'), bar(null)]).toEqual([80, 70]);
    const up = (hero: HeroId | null) => { const s = start(hero), p = s.players[0]!; run(s, JUMP); let top = 0; while (p.floor === AIR) { run(s, 0); top = Math.max(top, p.y); } return Math.floor(top / TOWER.floorGap); };
    expect([up('owl'), up(null)]).toEqual([2, 1]);
    const s = start('owl', 60), p = s.players[0]!, fall = () => { Object.assign(p, { floor: AIR, cameraY: 113, y: 111.7, vy: -5, comboFloors: 30, comboJumps: 8, comboTicks: 5 }); run(s, 0); };
    fall();
    expect([p.alive, p.floor >= 0, p.comboFloors, p.comboTicks, p.vx, p.vy]).toEqual([1, true, 30, comboTicks(0), 0, 0]);
    expect(p.y - p.cameraY).toBeGreaterThan(OWL.above - 0.2);
    expect(p.power).toBe(p.topFloor + OWL.every);
    p.topFloor = p.power; // so many floors later the clock is wound again
    fall();
    expect(p.alive).toBe(1);
    p.topFloor = 60;
    fall();
    expect(p.alive).toBe(0);
  });

  it('dragon: beats the wings once in a flight, twice from combo 50, and every beat fills the bar', () => {
    const s = fly('dragon', 0, 5), p = s.players[0]!, beat = () => { run(s, 0); p.vy = 3; const before = p.power; run(s, JUMP); return p.power > before; };
    Object.assign(p, { comboFloors: 10, comboJumps: 3, comboTicks: 30 });
    expect(beat()).toBe(true);
    expect(p.vy).toBeGreaterThan(DRAGON.beat - 1);
    expect(p.comboTicks).toBe(comboTicks(p.perks) - 1);
    expect(beat()).toBe(false);
    p.comboFloors = 50; p.buffer = 0;
    expect([beat(), beat()]).toEqual([true, false]);
    const faster = (hero: HeroId | null) => { const q = fly(hero, 0, 10); run(q, RIGHT, 10); return q.players[0]!.vx; };
    expect(faster('dragon')).toBeGreaterThan(faster(null) * 1.5);
  });
  it('dragon: a press just before the landing is still the next jump and wastes no wings', () => {
    const s = start('dragon'), p = s.players[0]!;
    run(s, JUMP); run(s, 0);
    while (p.vy > -3) run(s, 0);
    run(s, JUMP);
    expect(p.power).toBe(0);
    for (let i = 0; i < 9 && p.vy <= 0; i++) run(s, 0);
    expect(p.vy).toBeGreaterThan(10);
    expect(p.power).toBe(0);
  });

  it('a replay remembers the character, and with another one it is refused', () => {
    for (const hero of HEROES) {
      const log = new InputLog(), perks = withHero(packPerks({ run: 1, rescue: 1 }), hero);
      let tick = 0;
      const sim = play(9, { jitter: 4, lag: 7, reach: 4 }, 60 * 60, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), perks), replay = makeReplay(sim, log);
      expect(replay.perks).toBe(perks);
      expect(verifyReplay(replay)).toBe(true);
      expect(checksum(playReplay(replay))).toBe(checksum(sim));
      expect(verifyReplay({ ...replay, perks: 0 })).toBe(false);
    }
  }, 60000);
});
