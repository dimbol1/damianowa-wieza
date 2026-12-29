import { describe, expect, it } from 'vitest';
import { isPerks, packPerks } from '../src/core/perks';
import { HEROES, withHero } from '../src/core/powers';
import { exportBackup, importBackup } from '../src/meta/backup';
import { dailyPlan, duelPlan, ghostFor, isPlan, planAgain } from '../src/meta/plans';
import { settleRun } from '../src/meta/progress';
import { bestOf, duelOn, freshSave, loadSave, parseSave, writeSave, type SaveData } from '../src/meta/save';
import { lookFor, lookOf, packedPerks, sparks } from '../src/meta/shop';
import { RunStats } from '../src/meta/stats';
import { createSim } from '../src/core/simulation';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { LocalMatchService } from '../src/services/match';
import { InputLog, makeReplay, playReplay, ReplayInput, type Replay } from '../src/services/replay';
import { Ghost } from '../src/view/hero/Ghost';
import { RunKeeper } from '../src/view/runKeeper';
import { play } from './bot';
import { added } from './added';
import { RUNS_V091, SAVE_V091, SPARKS_V091 } from './saveV091';

const memory = (start: Record<string, string> = {}) => { const data = new Map(Object.entries(start)), s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }; return () => s; };
function record(seed: number, ticks: number, perks = 0): Replay {
  const log = new InputLog();
  let tick = 0;
  return makeReplay(play(seed, { jitter: 5, lag: 9, reach: 3 }, ticks, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), perks), log);
}
const GOLEM = withHero(packPerks({ combo: 1 }), 'golem');

describe('a save of v0.9.1, with the switch on and off', () => {
  const old = JSON.parse(SAVE_V091) as SaveData & { boost: boolean };
  it.each([true, false])('keeps sparks, purchases, skins and records, read twice and from a copy (%s)', async (boost) => {
    const text = JSON.stringify({ ...old, boost }), store = memory({ 'damianowa-wieza': text, 'damianowa-wieza-ranking': RUNS_V091 }), once = loadSave(store, 'pl'), board = new LocalLeaderboard(store);
    writeSave(store, once);
    const file = JSON.stringify({ game: 'damianowa-wieza', version: 1, save: { ...old, boost }, runs: JSON.parse(RUNS_V091) });
    const copy = (await importBackup(file, freshSave('en'), board))!, onTop = (await importBackup(file, once, board))!, own = (await importBackup(await exportBackup(once, board), freshSave('en'), board))!;
    for (const s of [once, loadSave(store, 'pl'), copy, onTop, own]) {
      expect(sparks(s)).toBe(SPARKS_V091 + added(s));
      for (const key of ['records', 'boosted', 'skins', 'outfits', 'dressed', 'skin', 'clothes', 'trails', 'trail', 'perks', 'heroPerks', 'gifts', 'early', 'total', 'gathered', 'missions', 'settings', 'bonus'] as const) expect(s[key], key).toEqual(old[key]);
      expect([packedPerks(s), lookOf(s)]).toEqual([GOLEM, 'rocky']);
      expect(bestOf(s)).toEqual(old.boosted);
      expect(s).not.toHaveProperty('boost');
    }
  });
});

describe('an own climb with abilities, climbed again from the list', () => {
  const replay = record(21, 1500, GOLEM), save = parseSave(SAVE_V091, 'pl'), plan = duelPlan({ seed: 21, target: replay.result.score }, GOLEM);
  it('has the same abilities, its ghost and its climber, whoever is worn now', () => {
    save.duel = { seed: 21, target: replay.result.score, perks: GOLEM, best: replay.result, replay };
    save.skin = 'dragon';
    expect([isPlan(plan), isPerks(plan.perks), planAgain(plan, save, 0)]).toEqual([true, true, plan]);
    expect(ghostFor(plan, save)).toEqual(replay);
    expect([lookFor(save, GOLEM), lookFor(save, packedPerks(save)), lookFor(save, 0), lookFor(save, 1)]).toEqual(['rocky', 'bumble', 'bumble', 'fox']);
    for (const h of HEROES) expect(lookFor(freshSave('pl'), withHero(0, h))).toBe(h);
    expect(parseSave(JSON.stringify(save), 'pl')).toEqual(save);
    const image = { setVisible: () => image, setPosition: () => image, setFrame: () => image, setFlipX: () => image, setAlpha: () => image }, ghost = new Ghost({ add: { image: () => image } } as never);
    ghost.follow(ghostFor(plan, save), 0);
    ghost.step(replay.ticks);
    expect(ghost.state).toEqual(playReplay(replay));
  });
  it('is not mixed with a challenge from somebody else on the same tower', () => {
    const link = duelPlan({ seed: 21, target: 9 }), clean = record(21, 900);
    expect([link.perks, ghostFor(link, save), duelOn(save, 21, 0)]).toEqual([0, null, null]);
    const other = parseSave(JSON.stringify(save), 'pl');
    settleRun(other, link, clean, new RunStats(21, createSim(21, [0]).players[0]!));
    expect(other.duel).toEqual({ seed: 21, target: 9, best: clean.result, replay: clean });
    // A ghost with other abilities than the duel says is a false one.
    expect(parseSave(JSON.stringify({ ...save, duel: { ...save.duel, perks: 5 } }), 'pl').duel!.replay).toBeNull();
    expect(parseSave(JSON.stringify({ ...save, daily: { day: 1, best: replay.result, replay } }), 'pl').daily!.replay).toBeNull();
  });
  it('is played, interrupted, finished and listed', async () => {
    const store = memory(), board = new LocalLeaderboard(store), make = () => new RunKeeper(new LocalMatchService(() => 1), board, store, () => save), input = new ReplayInput(replay.inputs);
    const go = (k: RunKeeper, n: number) => { for (let i = 0; i < n; i++) k.step(input.sample(k.sim!.tick, 0)); };
    const a = make();
    a.begin(plan);
    go(a, 700);
    a.keep(1000);
    const b = make();
    expect(b.restore(2000)).toBe(true);
    go(b, 800);
    const end = b.finish(3000)!;
    expect([end.replay, end.before, end.beforeHere]).toEqual([replay, { score: 2096679, floor: 1684, combo: 1443 }, replay.result]);
    expect((await board.top(5)).map((e) => e.replay)).toEqual([replay]);
    expect(dailyPlan(0).perks).toBe(0);
  });
});
