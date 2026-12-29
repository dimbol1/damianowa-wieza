import { describe, expect, it } from 'vitest';
import { net } from './added';
import { MOVE, SPRING, STEP_HZ, TOWER } from '../src/core/config';
import { AIR, jumpSpeed } from '../src/core/movement';
import { isPerks, perkLevel, PERKS, PERKS_MOST } from '../src/core/perks';
import { DRAGON, heroOf, HEROES, is, isMaster, MASTER, masters, OWL, PAPER, RECALL, withHero, type HeroId } from '../src/core/powers';
import { createSim, stepSim, type PlayerState, type SimState } from '../src/core/simulation';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { mergeSaves } from '../src/meta/backup';
import { isBest, SKINS } from '../src/meta/looks';
import { dailyPlan } from '../src/meta/plans';
import { freshSave, MASTERS, parseSave, type SaveData } from '../src/meta/save';
import { buy, canBuy, MASTER_TERMS, packedPerks, sparks, termsOf, type Item } from '../src/meta/shop';
import { InputLog, makeReplay, playReplay, verifyReplay } from '../src/services/replay';
import { itemName } from '../src/view/shopPanel';
import { play } from './bot';

const [RIGHT, JUMP] = [2, 4];
const ALL: readonly (HeroId | null)[] = [null, ...HEROES];
const run = (sim: SimState, buttons: number, steps = 1): void => { for (let i = 0; i < steps; i++) stepSim(sim, [{ tick: sim.tick, playerId: 0, buttons }]); };
/** The same moment for a master and for everybody else. */
const both = <T>(hero: HeroId | null, act: (s: SimState, p: PlayerState) => T, levels = 0): [plain: T, master: T] => {
  const one = (more: number): T => { const s = createSim(5, [0], 0, withHero(levels, hero) + more); return act(s, s.players[0]!); };
  return [one(0), one(MASTER)];
};
const air = (p: PlayerState, more: Partial<PlayerState>): void => void Object.assign(p, { floor: AIR, y: 9.99, x: 3, cameraY: -5, ...more });

describe('rules', () => {
  it('mastery is one more number on top of character and abilities', () => {
    for (const hero of ALL) for (const levels of [0, 1, PERKS_MOST]) {
      const perks = withHero(levels, hero) + MASTER;
      expect([heroOf(perks), isPerks(perks), ...PERKS.map((q) => perkLevel(perks, q))]).toEqual([hero, true, ...PERKS.map((q) => perkLevel(levels, q))]);
      expect(ALL.filter((h) => masters({ perks }, h))).toEqual([hero]);
      expect(HEROES.filter((h) => is({ perks }, h))).toEqual(hero ? [hero] : []);
      expect(masters({ perks: perks - MASTER }, hero)).toBe(false);
    }
    expect([MASTER + withHero(0, 'dragon') + 1024, 2 * MASTER].some(isPerks)).toBe(false);
  });
  it('Midnight jumps like one threshold higher, never above the fastest jump', () => {
    const leap = (floors: number) => (s: SimState, p: PlayerState): number => { Object.assign(p, { vx: 11, comboFloors: floors, comboJumps: 5, comboTicks: 90 }); run(s, JUMP); return p.vy + MOVE.gravity / STEP_HZ; }, vx = 11 - MOVE.groundBrake / STEP_HZ;
    const [plain, master] = both(null, leap(10));
    expect([plain, master]).toEqual([expect.closeTo(jumpSpeed(vx, 1), 5), expect.closeTo(jumpSpeed(vx, 2), 5)]);
    const [top, same] = both(null, leap(500), PERKS_MOST);
    expect(same).toBe(top);
    expect(same).toBeLessThanOrEqual(SPRING.most + 1e-9);
  });
  it('Origami is lifted once when he opens his wings, and never instead of the next jump', () => {
    const [plain, master] = both('paper', (s, p) => { air(p, { vy: -3 }); run(s, JUMP); const first = p.vy + MOVE.gravity / STEP_HZ; run(s, JUMP, 3); p.vy = -1; run(s, JUMP); return [first, p.vy < 0, p.power]; });
    expect([plain, master]).toEqual([[expect.closeTo(-3), true, 0], [expect.closeTo(PAPER.masterLift), true, 1]]);
    // Without a held jump nothing changes.
    const [a, b] = both('paper', (s, p) => { air(p, { vy: -3 }); run(s, RIGHT, 7); return [p.vy, p.vx]; });
    expect(b).toEqual(a);
    // Pressed just before the landing: it lands and jumps.
    const [, jumped] = both('paper', (s, p) => { run(s, JUMP); run(s, 0); while (p.vy > -3) run(s, 0); run(s, JUMP); const { power } = p; let landed = 0; for (let i = 0; i < 9 && p.vy <= 0; i++) { run(s, JUMP); landed = p.lastFloor; } return [power, p.vy > 10, landed]; });
    expect(jumped).toEqual([0, true, expect.any(Number)]);
  });
  it('Mossy may stumble three times in a combo', () => {
    const stumbles = (s: SimState, p: PlayerState): number => {
      Object.assign(p, { comboFloors: 12, comboJumps: 4, comboTicks: 100 });
      for (let n = 0; ; n++) { Object.assign(p, { floor: AIR, y: p.lastFloor * TOWER.floorGap + 0.02, vy: -1 }); run(s, 0); if (!p.comboFloors) { expect(p.power).toBe(0); return n; } }
    };
    expect(both('golem', stumbles)).toEqual([1, 3]);
  });
  it('the clock of the owl strikes at the full and at the half hour', () => {
    const strikes = both('owl', () => 0).map((_, master) => Array.from({ length: 24 }, (_x, jumps) => {
      const s = createSim(5, [0], 0, withHero(0, 'owl') + master * MASTER), p = s.players[0]!;
      Object.assign(p, { comboJumps: jumps, comboFloors: jumps * 2, comboTicks: jumps ? 100 : 0 });
      run(s, JUMP);
      return p.power;
    }).flatMap((power, jumps) => (power ? [jumps + 1] : [])));
    expect(strikes).toEqual([[OWL.every, 2 * OWL.every], [6, 12, 18, 24]]);
  });
  it('the dragon beats his wings harder', () => {
    const [plain, master] = both('dragon', (s, p) => { air(p, { vy: 3 }); run(s, JUMP); return p.vy + MOVE.gravity / STEP_HZ; });
    expect([plain, master]).toEqual([expect.closeTo(DRAGON.beat), expect.closeTo(DRAGON.masterBeat)]);
    expect(DRAGON.masterBeat / DRAGON.beat).toBeCloseTo(1.3);
  });
  it('a replay of a master is played again step by step, and without the mastery it is refused', () => {
    for (const hero of ALL) {
      const log = new InputLog(), sim = play(7, { jitter: 2, lag: 4, reach: 4, glide: true }, 60 * 60, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), withHero(PERKS_MOST, hero) + MASTER);
      const replay = makeReplay(sim, log);
      expect([replay.perks, verifyReplay(replay)]).toEqual([withHero(PERKS_MOST, hero) + MASTER, true]);
      expect(playReplay(replay)).toEqual(sim);
      // This minute has hardly a second stumble for Mossy, so nothing in it depends on his mastery.
      if (hero !== 'golem') expect(verifyReplay({ ...replay, perks: replay.perks! - MASTER }), String(hero)).toBe(false);
      tick = 0;
    }
  }, 120000);
  let tick = 0;
});

describe('shop and save', () => {
  const rich = (skins: SaveData['skins'] = [...HEROES], floor = 5000): SaveData => ({ ...freshSave('pl'), gathered: 500000, total: 1e9, records: { score: 1, floor, combo: 900 }, skins: [...skins] });
  const of = (id: (typeof MASTERS)[number]): Item => ({ kind: 'master', id });
  const again = (s: SaveData): SaveData => parseSave(JSON.stringify(s), 'pl');

  it('is bought once, for one character, and works only for him', () => {
    const save = rich();
    for (const id of MASTERS) {
      const had = net(save);
      expect([buy(save, of(id)), buy(save, of(id)), had - net(save)]).toEqual(['ok', 'have', MASTER_TERMS[id].price]);
      save.skin = id;
      expect(packedPerks(save)).toBe(withHero(0, id === SKINS[0] ? null : id) + MASTER + (id === 'dragon' ? RECALL : 0));
      save.mastered = save.mastered.filter((m) => m !== id);
      expect(isMaster(packedPerks(save))).toBe(false);
      save.mastered.push(id);
    }
    expect([again(save).mastered, sparks(again(save))]).toEqual([[...MASTERS], sparks(save)]);
    // In a challenge everybody is equal.
    expect(dailyPlan(0).perks).toBe(0);
  });
  it('asks for a zone, and for the character himself', () => {
    expect(canBuy(rich(undefined, 1499), of('dragon'))).toBe('zone');
    expect(canBuy(rich(undefined, 1500), of('dragon'))).toBe('ok');
    expect(termsOf(rich(['paper']), of('dragon'))).toBeNull();
    expect(canBuy(rich([]), of('night'))).toBe('ok');
    const prices = MASTERS.map((id) => MASTER_TERMS[id].price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
  it('an old, a damaged and a foreign save are safe', () => {
    const { mastered: _m, ...old } = rich();
    expect([parseSave(JSON.stringify(old), 'pl').mastered, sparks(parseSave(JSON.stringify(old), 'pl'))]).toEqual([[], sparks(rich())]);
    for (const bad of [null, 7, 'night', { night: 1 }]) expect(parseSave(JSON.stringify({ ...old, mastered: bad }), 'pl').mastered).toEqual([]);
    expect(parseSave(JSON.stringify({ ...rich(['owl']), mastered: ['owl', 'owl', 'dragon', 'fox', 3] }), 'pl').mastered).toEqual(['owl']);
    const a = { ...rich(), mastered: ['night', 'owl'] } as SaveData, b = { ...rich(), mastered: ['owl', 'dragon'] } as SaveData;
    expect(mergeSaves(a, b).mastered).toEqual(['night', 'owl', 'dragon']);
  });
  it('has a name and a text for everybody, and one best skin each', () => {
    for (const t of [pl, en]) for (const id of MASTERS) expect([itemName(of(id), t).includes(t.masterNames[id]), t.masterText[id].length > 10]).toEqual([true, true]);
    expect((['gold', 'holo', 'geode', 'crownjewel', 'starborn'] as const).every(isBest)).toBe(true);
    expect((['night', 'dragon', 'fossil', 'astro'] as const).some(isBest)).toBe(false);
  });
});
