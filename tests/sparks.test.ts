import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../src/core/config';
import { createSim } from '../src/core/simulation';
import { exportBackup, importBackup } from '../src/meta/backup';
import { climbPlan, dailyPlan, trainingPlan, type Plan } from '../src/meta/plans';
import { BONUS, comboSparks, heightSparks, runSparks, settleRun, type Rewards } from '../src/meta/progress';
import { freshSave, loadSave, parseSave, writeSave, type SaveData } from '../src/meta/save';
import { buy, nextGoal, sparks, trialSave } from '../src/meta/shop';
import { RunStats } from '../src/meta/stats';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { LocalMatchService } from '../src/services/match';
import type { Replay } from '../src/services/replay';
import { RunKeeper } from '../src/view/runKeeper';
import { added } from './added';
import { SAVE_V061, SPARKS_V061 } from './saveV061';

const DAY = 86_400_000, TODAY = 20813;
function memory(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start)), s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  return () => s;
}
const result = (floor: number, combo = 0, score = floor * 10) => ({ score, floor, combo });
const replay = (r: ReturnType<typeof result>, perks = 0): Replay => ({ rules: RULES_VERSION, seed: 1, ticks: 0, inputs: '', result: r, ...(perks ? { perks } : {}) });
const stats = () => new RunStats(1, createSim(1, [0]).players[0]!);
const climb = (save: SaveData, score: number, day = 0, plan: Plan = climbPlan(0)): Rewards => settleRun(save, plan, replay(result(1, 0, score)), stats(), day);

describe('sparks of a climb', () => {
  it('one for five floors, and every threshold of the combo pays more than the one before', () => {
    expect([0, 4, 5, 654].map((f) => heightSparks(result(f)))).toEqual([0, 0, 1, 130]);
    expect([0, 9, 10, 25, 632].map((c) => comboSparks(result(0, c)))).toEqual([0, 0, 5, 15, 230]);
    // The best climb of Damian brought 105.
    expect(runSparks(result(654, 632))).toBe(360);
  });
  it('the parts are the sum, and the save gets exactly that', () => {
    const save = freshSave('pl');
    save.records = result(1, 0, 10);
    const got = settleRun(save, climbPlan(0), replay(result(130, 26, 5000)), stats(), TODAY), sum = (l: { reward: number }[]) => l.reduce((n, x) => n + x.reward, 0);
    expect(got.bonuses).toEqual(['day', 'record']);
    expect(got.sparks).toBe(got.height + got.combo + sum(got.missions) + sum(got.achievements) + BONUS.day + BONUS.record);
    expect(sparks(save)).toBe(got.sparks);
  });
});

describe('a bonus is paid once', () => {
  it('for the first finished climb of a day, whatever the clock does later', () => {
    const save = freshSave('pl');
    expect(climb(save, 10, TODAY).bonuses).toEqual(['day']);
    for (const day of [TODAY, TODAY - 1, 1]) expect(climb(save, 5, day).bonuses, String(day)).toEqual([]);
    expect(climb(save, 5, TODAY).bonuses).toEqual([]);
    expect(climb(save, 5, TODAY + 1).bonuses).toEqual(['day']);
    // Days without a climb cost nothing.
    expect(climb(save, 5, TODAY + 9).bonuses).toEqual(['day']);
  });
  it('for the tower of the day, once for every tower', () => {
    const save = freshSave('pl'), plan = dailyPlan(TODAY * DAY);
    climb(save, 10, TODAY);
    expect(climb(save, 5, TODAY, plan).bonuses).toEqual(['challenge']);
    expect(climb(save, 5, TODAY, plan).bonuses).toEqual([]);
    expect(climb(save, 5, TODAY, dailyPlan((TODAY - 3) * DAY)).bonuses).toEqual([]);
    // Begun before midnight, finished after it: today's first climb, and no second time for the tower of yesterday.
    expect(climb(save, 5, TODAY + 1, plan).bonuses).toEqual(['day']);
    expect(climb(save, 5, TODAY + 1, dailyPlan((TODAY + 1) * DAY)).bonuses).toEqual(['challenge']);
  });
  it('for a record that was really beaten, with or without abilities: there is one', () => {
    const save = freshSave('pl');
    expect([climb(save, 100), climb(save, 100), climb(save, 101), climb(save, 101)].map((r) => r.bonuses)).toEqual([[], [], ['record'], []]);
    const boosted = (score: number) => settleRun(save, climbPlan(3), replay(result(1, 0, score), 3), stats()).bonuses;
    expect([boosted(50), boosted(101), boosted(120), boosted(120)]).toEqual([[], [], ['record'], []]);
    expect([climb(save, 119), climb(save, 121)].map((r) => r.bonuses)).toEqual([[], ['record']]);
  });
  it('not again after loading the page or importing any save', async () => {
    const board = new LocalLeaderboard(memory()), store = memory(), save = freshSave('pl'), plan = dailyPlan(TODAY * DAY);
    climb(save, 10, TODAY - 1);
    const old = await exportBackup(save, board);
    climb(save, 20, TODAY, plan);
    const now = await exportBackup(save, board), had = sparks(save);
    writeSave(store, save);
    for (const again of [loadSave(store, 'pl'), (await importBackup(old, save, board))!, (await importBackup(now, save, board))!, (await importBackup(now, parseSave(JSON.stringify(JSON.parse(old).save), 'pl'), board))!]) {
      expect(sparks(again)).toBe(had);
      expect(climb(again, 20, TODAY, plan).bonuses).toEqual([]);
      expect(sparks(again)).toBe(had);
    }
    expect(parseSave(JSON.stringify({ ...save, bonus: { day: 'x', challenge: -4 } }), 'pl').bonus).toEqual({ day: 0, challenge: 0 });
  });
  it('a climb that was left brings no bonus for the day, a finished one does, and a test brings nothing at all', () => {
    const save = freshSave('pl'), keeper = new RunKeeper(new LocalMatchService(() => 7), new LocalLeaderboard(memory()), memory(), () => save), now = TODAY * DAY + 5;
    const run = (plan: Plan, fell: boolean): Rewards => {
      keeper.begin(plan);
      const p = keeper.sim!.players[0]!;
      Object.assign(p, { topFloor: 30, alive: fell ? 0 : 1 });
      return keeper.finish(now)!.rewards;
    };
    expect(run(trainingPlan(0), true)).toMatchObject({ sparks: 0, bonuses: [] });
    expect(run(trainingPlan(900, 3), true).sparks).toBe(0);
    expect([save.gathered, save.bonus]).toEqual([0, undefined]);
    expect(run(climbPlan(0), false).bonuses).toEqual([]);
    expect(run(climbPlan(0), true).bonuses).toEqual(['day']);
    expect(keeper.finish(now)).toBeNull();
  });
});

describe('nobody loses anything', () => {
  it('a save of v0.6.1 has the same sparks and gets the bonus from today on', () => {
    const save = parseSave(SAVE_V061, 'pl'), before = JSON.stringify(save);
    expect(sparks(save)).toBe(SPARKS_V061 + added(save));
    const had = sparks(save);
    expect(parseSave(before, 'pl')).toEqual(save);
    const got = climb(save, 10, TODAY);
    expect(got.bonuses).toEqual(['day']);
    expect(sparks(save)).toBe(had + got.sparks);
  });
});

describe('the next thing to save for', () => {
  it('is the cheapest that only needs sparks, then what can be bought, then what needs points', () => {
    const save = freshSave('pl');
    expect(nextGoal(save)).toEqual({ item: { kind: 'skin', id: 'fox' }, missing: 150, of: 'sparks', share: 0 });
    save.gathered = 200;
    expect(nextGoal(save)).toMatchObject({ item: { id: 'bones' }, missing: 100, of: 'sparks' });
    save.gathered = 5000;
    expect(nextGoal(save)).toMatchObject({ item: { id: 'gold' }, missing: 0, share: 1 });
    for (const id of ['fox', 'bones', 'cat', 'astro', 'gold'] as const) expect(buy(save, { kind: 'skin', id })).toBe('ok');
    // Everything else waits for a zone.
    expect(nextGoal(save)).toBeNull();
    save.records = result(60);
    save.total = 4000;
    expect(nextGoal(save)).toMatchObject({ item: { kind: 'perk', id: 'combo' }, missing: 4500, of: 'points', share: 4000 / 8500 });
    save.records = result(1000, 400);
    save.total = 1e9;
    expect(nextGoal(trialSave(save, 'all'))).toBeNull();
  });
});
