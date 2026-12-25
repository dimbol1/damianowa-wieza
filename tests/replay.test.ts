import { describe, expect, it } from 'vitest';
import { checksum } from '../src/core/checksum';
import { exportBackup, importBackup } from '../src/meta/backup';
import { parseSave } from '../src/meta/save';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { LocalMatchService } from '../src/services/match';
import { InputLog, isInputLog, makeReplay, playReplay, verifyReplay, type Replay } from '../src/services/replay';
import { climbPlan, planAgain, trainingPlan } from '../src/meta/plans';
import { RunKeeper } from '../src/view/runKeeper';
import { play } from './bot';

function memory() {
  const data = new Map<string, string>();
  const s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  return () => s;
}
function record(seed: number, ticks = 2400) {
  const log = new InputLog();
  let tick = 0;
  const sim = play(seed, { jitter: 5, lag: 9, reach: 3 }, ticks, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }));
  return { sim, replay: makeReplay(sim, log) };
}
const runs = [1, 2, 3, 4, 5, 6].map((s) => record(s));

describe('replay', () => {
  it('gives exactly the same state and result, also after saving as text', () => {
    for (const { sim, replay } of runs) {
      const copy = JSON.parse(JSON.stringify(replay)) as Replay;
      expect(checksum(playReplay(copy))).toBe(checksum(sim));
      expect(verifyReplay(copy)).toBe(true);
    }
  });
  it('notices a changed score, tower, length, inputs or rules', () => {
    const r = runs[1]!.replay;
    const bad: unknown[] = [null, {}, { ...r, seed: r.seed + 1 }, { ...r, ticks: r.ticks - 300 }, { ...r, inputs: '' }, { ...r, inputs: 'zz9' },
      { ...r, rules: r.rules + 1 }, { ...r, ticks: 1e9 }, { ...r, result: { ...r.result, score: r.result.score + 10 } }];
    for (const b of bad) expect(verifyReplay(b)).toBe(false);
  });
  it('stays small and can be continued after an interruption', () => {
    const { replay } = runs[0]!;
    expect(isInputLog(replay.inputs)).toBe(true);
    const parts = replay.inputs.split(','), half = Math.floor(parts.length / 2);
    const log = new InputLog(parts.slice(0, half).join(','));
    let tick = 0;
    parts.forEach((p, i) => { tick += parseInt(p.slice(0, -1), 36); if (i >= half) log.add({ tick, playerId: 0, buttons: Number(p.slice(-1)) }); });
    expect(log.toString()).toBe(replay.inputs);
  });
});

describe('local leaderboard and backup', () => {
  it('keeps true runs in order, each once, and refuses false ones', async () => {
    const board = new LocalLeaderboard(memory());
    for (const { replay } of runs) expect(await board.submit({ at: 1, replay })).toBeGreaterThan(0);
    await board.submit({ at: 2, replay: runs[0]!.replay });
    const top = await board.top(10), scores = top.map((e) => e.replay.result.score);
    expect(scores).toEqual(runs.map((r) => r.replay.result.score).sort((a, b) => b - a));
    const { replay } = runs[1]!;
    expect(await board.submit({ at: 3, replay: { ...replay, result: { ...replay.result, score: 1e6 } } })).toBe(-1);
  });
  it('a backup moves everything to an empty phone and never lowers a record', async () => {
    const from = new LocalLeaderboard(memory()), to = new LocalLeaderboard(memory());
    await from.submit({ at: 1, replay: runs[0]!.replay });
    const old = parseSave('{"version":1,"lang":"en","controls":"buttons","records":{"score":900,"floor":40,"combo":12}}', 'pl');
    const now = parseSave('{"version":1,"lang":"pl","records":{"score":500,"floor":60,"combo":3}}', 'pl');
    const text = await exportBackup(old, from);
    expect(await importBackup(text, now, to)).toEqual({ ...old, records: { score: 900, floor: 60, combo: 12 } });
    expect(await to.top(5)).toEqual(await from.top(5));
    for (const bad of ['', '{', 'null', '[]', '{"game":"other","version":1}']) expect(await importBackup(bad, now, to)).toBeNull();
  });
});

describe('run keeper', () => {
  function keeper(startFloor: number) {
    const store = memory(), save = parseSave(null, 'pl'), board = new LocalLeaderboard(store);
    let seed = 7;
    const make = () => new RunKeeper(new LocalMatchService(() => seed++), board, store, () => save);
    const k = make();
    k.begin(startFloor ? trainingPlan(startFloor) : climbPlan(0));
    const steps = (runs: RunKeeper, n: number) => {
      for (let i = 0; i < n; i++) {
        const sim = runs.sim!, f = { tick: sim.tick, playerId: 0, buttons: sim.tick % 40 < 5 ? 4 : 0 };
        runs.step(f);
      }
    };
    return { k, make, save, board, steps };
  }
  it('saves records and a true replay, also for a run interrupted on the way', async () => {
    const { k, make, save, board, steps } = keeper(0);
    steps(k, 130);
    k.keep(1000);
    const again = make();
    expect(again.restore(2000)).toBe(true);
    steps(again, 200);
    const end = again.finish(3000)!;
    expect(end.result.floor).toBeGreaterThan(0);
    expect(save.records).toEqual(end.result);
    expect((await board.top(1))[0]!.replay.result).toEqual(end.result);
    expect(again.finish(3000)).toBeNull();
    expect(make().restore(3000)).toBe(false);
    const seed = again.sim!.seed;
    again.begin(planAgain(again.plan, save, 0));
    expect(again.sim!.seed).not.toBe(seed);
  });
  it('a run from a chosen floor changes nothing', async () => {
    const { k, save, board, steps } = keeper(120);
    steps(k, 100);
    expect(k.finish(1)!.counts).toBe(false);
    expect(save.records).toEqual({ score: 0, floor: 0, combo: 0 });
    expect(await board.top(1)).toEqual([]);
    k.begin(planAgain(k.plan, save, 0));
    expect(k.sim!.players[0]!.floor).toBe(120);
  });
});
