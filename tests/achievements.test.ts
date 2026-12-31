import { describe, expect, it, vi } from 'vitest';
import { en } from '../src/locales/en';
import { pl } from '../src/locales/pl';
import { RULES_VERSION } from '../src/core/config';
import { createSim } from '../src/core/simulation';
import { ACHIEVEMENTS, GROUPS, reached, reachedSince } from '../src/meta/achievements';
import { exportBackup, importBackup, mergeSaves } from '../src/meta/backup';
import { freshMissions } from '../src/meta/missions';
import { climbPlan } from '../src/meta/plans';
import { settleRun } from '../src/meta/progress';
import { freshSave, loadSave, parseSave, startOver, writeSave } from '../src/meta/save';
import { buy, HERO_TERMS, sparks, trialSave } from '../src/meta/shop';
import { RunStats } from '../src/meta/stats';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { achievementText } from '../src/view/missionsPanel';
import { added } from './added';
import { RUNS_V091, SAVE_V091, SPARKS_V091 } from './saveV091';

function memory(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start)), s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  return () => s;
}
const ids = (list: readonly { id: string }[]) => list.map((a) => a.id);

describe('achievements', () => {
  it('a new player has none, a full collection has all of its kind', () => {
    expect(reached(freshSave('pl'))).toEqual([]);
    const all = trialSave(freshSave('pl'), 'all'), got = ids(reached(all));
    for (const a of ACHIEVEMENTS) if (['heroes', 'skins', 'trails', 'kit', 'masters'].includes(a.kind)) expect(got, a.id).toContain(a.id);
    expect(sparks(all)).toBe(0);
  });
  it('each stands in one group, gets harder and pays more, and has a text in both languages', () => {
    expect(new Set(GROUPS.flat()).size).toBe(GROUPS.flat().length);
    for (const kind of new Set(ACHIEVEMENTS.map((a) => a.kind))) {
      expect(GROUPS.flat()).toContain(kind);
      const list = ACHIEVEMENTS.filter((a) => a.kind === kind);
      for (let i = 1; i < list.length; i++) { expect(list[i]!.at).toBeGreaterThan(list[i - 1]!.at); expect(list[i]!.reward).toBeGreaterThan(list[i - 1]!.reward); }
    }
    vi.stubGlobal('document', { documentElement: { lang: 'en' } });
    for (const t of [pl, en]) {
      const texts = ACHIEVEMENTS.map((a) => achievementText(a, t));
      expect(new Set(texts).size).toBe(texts.length);
      for (const x of texts) expect(x).not.toMatch(/\$|undefined/);
    }
  });
  it('a character pays part of his price back at once, and only once', () => {
    const save = freshSave('pl');
    save.gathered = HERO_TERMS.paper.price; save.total = HERO_TERMS.paper.points; save.records = { score: 0, floor: 120, combo: 100 };
    const had = reached(save), before = sparks(save);
    expect(buy(save, { kind: 'skin', id: 'paper' })).toBe('ok');
    expect(ids(reachedSince(had, save))).toEqual(['heroes-1']);
    expect(sparks(save)).toBe(before - HERO_TERMS.paper.price + 150);
    expect(sparks(parseSave(JSON.stringify(save), 'pl'))).toBe(sparks(save));
    expect(sparks(mergeSaves(save, save))).toBe(sparks(save));
  });
  it('sums and missions count in the climb that completes them', () => {
    const save = freshSave('pl'), stats = new RunStats(1, createSim(1, [0]).players[0]!);
    save.total = 49995;
    save.missions = { next: 7, active: [{ id: 6, have: 0 }, { id: 5, have: 0 }, { id: 0, have: 0 }] };
    const got = settleRun(save, climbPlan(0), { rules: RULES_VERSION, seed: 1, ticks: 0, inputs: '', result: { score: 100, floor: 10, combo: 0 } }, stats);
    expect(ids(got.achievements)).toEqual(['points-50000', 'missions-5']);
    expect(freshMissions().next).toBe(3);
  });
  it('an old save only gains', () => {
    const save = parseSave(SAVE_V091, 'pl');
    expect(added(save)).toBeGreaterThan(0);
    expect(sparks(save)).toBe(SPARKS_V091 + added(save));
  });
});

describe('starting over', () => {
  it('leaves nothing but the settings, and the exported file brings everything back', async () => {
    const store = memory({ 'damianowa-wieza': SAVE_V091, 'damianowa-wieza-ranking': RUNS_V091 }), board = new LocalLeaderboard(store), old = loadSave(store, 'pl');
    old.controls = 'buttons'; old.leftHanded = true; old.settings.battery = true;
    const file = await exportBackup(old, board);
    await board.clear();
    writeSave(store, startOver(old));
    const now = loadSave(store, 'en');
    expect(now).toEqual({ ...freshSave('pl'), controls: 'buttons', leftHanded: true, settings: old.settings });
    expect([sparks(now), reached(now).length, now.tips, (await board.top(10)).length]).toEqual([0, 0, true, 0]);
    const back = (await importBackup(file, now, board))!;
    expect(sparks(back)).toBe(sparks(old));
    for (const key of ['records', 'boosted', 'skins', 'outfits', 'heroPerks', 'total', 'missions', 'bonus'] as const) expect(back[key], key).toEqual(old[key]);
  });
});
