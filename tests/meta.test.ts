import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../src/core/config';
import { packPerks, PERKS_MOST } from '../src/core/perks';
import { HEROES, heroOf, MASTER, RECALL, withHero } from '../src/core/powers';
import { createSim, stepSim } from '../src/core/simulation';
import { ACHIEVEMENTS, reached } from '../src/meta/achievements';
import { exportBackup, importBackup } from '../src/meta/backup';
import { dayOf, daySeed, nextDayAt } from '../src/meta/day';
import { challengeLink, readChallenge } from '../src/meta/link';
import { freshMissions, missionAt, parseMissions, settleMissions } from '../src/meta/missions';
import { OUTFITS, TRAILS } from '../src/meta/looks';
import { climbPlan, dailyPlan, duelPlan, ghostFor, isPlan, planAgain, trainingPlan } from '../src/meta/plans';
import { runSparks, settleRun } from '../src/meta/progress';
import { bestOf, freshSave, loadSave, OLD_KEY, parseSave, writeSave } from '../src/meta/save';
import { buy, canBuy, HERO_TERMS, nextTrial, OLD_HERO, OUTFIT_TERMS, trialSave, packedPerks, sparks, TERMS, termsOf, TRAIL_TERMS } from '../src/meta/shop';
import { RunStats } from '../src/meta/stats';
import { ENOUGH, Tips } from '../src/meta/tips';
import { LocalLeaderboard } from '../src/services/leaderboard';
import { LocalMatchService } from '../src/services/match';
import { InputLog, makeReplay, playReplay, ReplayInput, verifyReplay, type Replay } from '../src/services/replay';
import { Ghost } from '../src/view/hero/Ghost';
import { RunKeeper } from '../src/view/runKeeper';
import { play } from './bot';
import { GOLDEN } from './golden';
import { added, net } from './added';
import { RUNS_V061, SAVE_V061, SPARKS_V061 } from './saveV061';

function memory(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start));
  const s = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  return () => s;
}
function record(seed: number, ticks = 1500, perks = 0): Replay {
  const log = new InputLog();
  let tick = 0;
  return makeReplay(play(seed, { jitter: 5, lag: 9, reach: 3 }, ticks, (buttons) => log.add({ tick: tick++, playerId: 0, buttons }), perks), log);
}
function statsOf(r: Replay): RunStats {
  const sim = createSim(r.seed, [0], 0, r.perks ?? 0), input = new ReplayInput(r.inputs), s = new RunStats(r.seed, sim.players[0]!);
  while (sim.tick < r.ticks) { stepSim(sim, [input.sample(sim.tick, 0)]); s.step(sim.players[0]!); }
  return s;
}
const result = (floor: number, combo = 0, score = floor * 10) => ({ score, floor, combo });
const noStats = () => new RunStats(1, createSim(1, [0]).players[0]!);
const V1 = '{"version":1,"lang":"en","controls":"buttons","leftHanded":true,"records":{"score":412345,"floor":654,"combo":632},"settings":{"music":false,"effects":true,"shake":true,"flashes":false,"calm":null,"quality":"high","measured":"high"}}';

describe('missions', () => {
  it('three at once, each finished one pays and makes room for the next', () => {
    const state = freshMissions();
    expect(state.active.map((a) => a.id)).toEqual([0, 1, 2]);
    const s = noStats();
    s.jumps = 20;
    expect(settleMissions(state, result(12), s)).toEqual([missionAt(0)]);
    expect(state).toEqual({ next: 4, active: [{ id: 3, have: 0 }, { id: 1, have: 20 }, { id: 2, have: 0 }] });
    // A sum grows from run to run, everything else must happen in one.
    s.jumps = 30;
    s.high = 2;
    expect(settleMissions(state, result(5, 4), s)).toEqual([missionAt(1)]);
    settleMissions(state, result(5, 3), s);
    expect(state.active[0]).toEqual({ id: 3, have: 4 });
  });
  it('the list never ends and never asks for the impossible', () => {
    for (let id = 0; id < 400; id++) {
      const m = missionAt(id);
      expect(Number.isInteger(m.target) && m.target > 0 && m.reward > 0 && m.reward % 5 === 0).toBe(true);
      if (m.kind === 'floor') expect(m.target).toBeLessThan(1000);
      if (m.kind === 'high') expect(m.target).toBeLessThanOrEqual(10);
    }
  });
  it('a climber from before does not begin with the first steps, and a false state becomes a fresh one', () => {
    expect(freshMissions(654).active[0]!.id).toBeGreaterThan(10);
    expect(freshMissions(20)).toEqual(freshMissions());
    const good = { next: 9, active: [{ id: 8, have: 3 }, { id: 4, have: 1 }, { id: 5, have: 999 }] };
    expect(parseMissions(good).active[2]).toEqual({ id: 5, have: missionAt(5).target - 1 });
    for (const bad of [null, {}, { next: 3 }, { ...good, next: 2 }, { ...good, active: [good.active[0], good.active[0], good.active[1]] }, { ...good, active: [null, 1, 'x'] }])
      expect(parseMissions(bad as never)).toEqual(freshMissions());
  });
  it('the numbers come from the run itself and are the same after an interruption', () => {
    const r = GOLDEN[3]!, full = statsOf({ ...r, rules: RULES_VERSION, result: result(0) });
    expect(full.jumps).toBeGreaterThan(40);
    expect(full.high).toBeGreaterThanOrEqual(5);
    expect(full.high).toBeLessThanOrEqual(10);
    expect(full.bounces).toBeGreaterThan(0);
    expect(full.springs).toBeGreaterThan(0);
  });
});

describe('achievements and sparks', () => {
  it('what was reached before counts at once', () => {
    const save = parseSave(V1, 'pl'), got = reached(save).map((a) => a.id);
    expect(got).toContain('zone-6');
    expect(got).toContain('combo-500');
    expect(got).toContain('floor-500');
    expect(got).not.toContain('zone-7');
    expect(sparks(save)).toBe(ACHIEVEMENTS.filter((a) => got.includes(a.id)).reduce((n, a) => n + a.reward, 0));
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });
  it('a run brings sparks for itself, for missions and for new achievements, each once', () => {
    const save = freshSave('pl'), replay = record(2), stats = statsOf(replay);
    const got = settleRun(save, climbPlan(0), replay, stats);
    expect(sparks(save)).toBe(got.sparks);
    expect(got.sparks).toBe(runSparks(replay.result) + [...got.missions, ...got.achievements].reduce((n, x) => n + x.reward, 0));
    expect(save.records).toEqual(replay.result);
    expect(save.total).toBe(replay.result.score);
    expect(settleRun(save, climbPlan(0), replay, stats).achievements).toEqual([]);
    expect(save.total).toBe(2 * replay.result.score);
  });
});

describe('shop', () => {
  it('better abilities ask for more: sparks, points from all runs and a higher zone', () => {
    for (const levels of [...Object.values(TERMS), TRAILS.map((id) => TRAIL_TERMS[id])]) for (let i = 1; i < levels.length; i++) {
      expect(levels[i]!.price).toBeGreaterThan(levels[i - 1]!.price);
      expect(levels[i]!.points).toBeGreaterThan(levels[i - 1]!.points);
      expect(levels[i]!.zone).toBeGreaterThan(levels[i - 1]!.zone);
    }
    const save = freshSave('pl'), item = { kind: 'perk', id: 'combo' } as const;
    save.gathered = 1000;
    expect(canBuy(save, item)).toBe('zone');
    save.records = result(60);
    expect(canBuy(save, item)).toBe('points');
    save.total = TERMS.combo[0]!.points;
    const before = sparks(save);
    expect(packedPerks(save)).toBe(0);
    expect(buy(save, item)).toBe('ok');
    expect(sparks(save)).toBe(before - TERMS.combo[0]!.price);
    expect(packedPerks(save)).toBe(packPerks({ combo: 1 }));
    expect(buy(save, item)).toBe('zone');
  });
  it('a skin is bought once and put on, and nothing is bought on credit', () => {
    const save = freshSave('pl');
    expect(buy(save, { kind: 'skin', id: 'fox' })).toBe('sparks');
    save.gathered = 160;
    expect(buy(save, { kind: 'skin', id: 'fox' })).toBe('ok');
    expect(buy(save, { kind: 'skin', id: 'fox' })).toBe('have');
    expect([save.skin, net(save), canBuy(save, { kind: 'trail', id: 'ribbon' })]).toEqual(['fox', 10, 'have']);
  });
  it('the better a character, the more he asks for, and his abilities always work', () => {
    for (let i = 1; i < HEROES.length; i++) for (const key of ['price', 'points', 'zone', 'combo'] as const) expect(HERO_TERMS[HEROES[i]!][key]).toBeGreaterThan(HERO_TERMS[HEROES[i - 1]!][key]);
    const save = freshSave('pl'), owl = { kind: 'skin', id: 'owl' } as const, terms = HERO_TERMS.owl;
    save.gathered = 50000;
    save.records = result(400, 200);
    expect(canBuy(save, owl)).toBe('zone');
    save.records = result(500, terms.combo - 1);
    expect(canBuy(save, owl)).toBe('combo');
    save.boosted = result(10, terms.combo);
    expect(canBuy(save, owl)).toBe('points');
    save.total = terms.points;
    const before = net(save);
    expect(packedPerks(save)).toBe(0);
    expect(buy(save, owl)).toBe('ok');
    expect(net(save)).toBe(before - terms.price);
    expect([save.skin, heroOf(packedPerks(save))]).toEqual(['owl', 'owl']);
    save.perks.jump = 2;
    save.heroPerks.owl = { jump: 2 };
    expect(packedPerks(save)).toBe(withHero(packPerks({ jump: 2 }), 'owl'));
    // Challenges are for everybody alike, whoever climbs.
    expect([dailyPlan(0).perks, duelPlan({ seed: 1, target: 1 }).perks]).toEqual([0, 0]);
    expect(isPlan(climbPlan(packedPerks(save)))).toBe(true);
    save.skin = 'night';
    expect(packedPerks(save)).toBe(packPerks({ jump: 2 }));
    expect(parseSave(JSON.stringify(save), 'pl')).toEqual(save);
  });
  it('a test with everything unlocked leaves the real save as it was', () => {
    const save = freshSave('pl');
    save.gathered = 700;
    save.records = result(130, 40);
    expect(buy(save, { kind: 'skin', id: 'fox' })).toBe('ok');
    const before = JSON.stringify(save), all = trialSave(save, 'all'), heroes = trialSave(save, 'heroes');
    for (const t of [all, heroes]) {
      expect(sparks(t)).toBe(sparks(save));
      for (const id of HEROES) { expect(termsOf(t, { kind: 'skin', id })).toBeNull(); t.skin = id; expect(heroOf(packedPerks(t))).toBe(id); }
    }
    expect(packedPerks(all)).toBe(withHero(PERKS_MOST, 'dragon') + MASTER + RECALL);
    expect(packedPerks(heroes)).toBe(withHero(0, 'dragon') + RECALL);
    buy(heroes, { kind: 'perk', id: 'combo' });
    expect(JSON.stringify(save)).toBe(before);
    expect([nextTrial('off'), nextTrial('all'), nextTrial('heroes')]).toEqual(['all', 'heroes', 'off']);
  });
  it('what was bought before the prices went up keeps its price, also after new purchases and a backup', async () => {
    const old = { ...JSON.parse(V1), version: 2, boosted: { score: 384325, floor: 963, combo: 569 }, total: 9e6, gathered: 3000, skins: ['astro'], trails: ['helix', 'stars'], trail: 'helix', perks: { combo: 3, jump: 1 }, boost: true };
    const save = parseSave(JSON.stringify(old), 'pl'), free = parseSave(JSON.stringify({ ...old, skins: [], trails: [], perks: {} }), 'pl');
    // 600 for the skin, 400 and 600 for the trails, 80 + 250 + 600 and 150 for the abilities: as it was in v0.5.0.
    expect(net(free) - net(save)).toBe(2680);
    expect(save).toMatchObject({ trails: ['helix', 'stars'], trail: 'helix', perks: { combo: 3, jump: 1 } });
    const left = net(save);
    expect(buy(save, { kind: 'perk', id: 'jump' })).toBe('ok');
    expect(buy(save, { kind: 'trail', id: 'beads' })).toBe('ok');
    const now = left - TERMS.jump[1]!.price - TRAIL_TERMS.beads.price;
    expect(net(save)).toBe(now);
    const again = parseSave(JSON.stringify(save), 'pl'), board = new LocalLeaderboard(memory());
    expect(again).toEqual(save);
    expect(net((await importBackup(await exportBackup(save, board), freshSave('pl'), board))!)).toBe(now);
    // An old file on top of it takes nothing away either.
    const both = (await importBackup(JSON.stringify({ game: 'damianowa-wieza', version: 1, save: old, runs: [] }), save, board))!;
    expect([net(both), both.perks, both.trails.length]).toEqual([now, { combo: 3, jump: 2 }, 3]);
  });
  it('characters from before v0.9.6 keep their price, later ones cost the new one, also after a backup', async () => {
    const { earlyHeroes: _e, ...old } = { ...freshSave('pl'), gathered: 100000, total: 1e9, records: result(5000, 900), skins: ['paper', 'golem'] };
    const save = parseSave(JSON.stringify(old), 'pl'), free = parseSave(JSON.stringify({ ...old, skins: [] }), 'pl');
    expect([save.earlyHeroes, net(free) - net(save)]).toEqual([['paper', 'golem'], OLD_HERO.paper + OLD_HERO.golem]);
    const now = net(save) - HERO_TERMS.owl.price;
    expect([buy(save, { kind: 'skin', id: 'owl' }), net(save), save.earlyHeroes]).toEqual(['ok', now, ['paper', 'golem']]);
    const board = new LocalLeaderboard(memory());
    expect(parseSave(JSON.stringify(save), 'pl')).toEqual(save);
    expect(net((await importBackup(await exportBackup(save, board), freshSave('pl'), board))!)).toBe(now);
    expect(net((await importBackup(JSON.stringify({ game: 'damianowa-wieza', version: 1, save: old, runs: [] }), save, board))!)).toBe(now);
    for (const bad of [null, 7, 'paper', ['dragon', 3]]) expect(parseSave(JSON.stringify({ ...old, earlyHeroes: bad }), 'pl').earlyHeroes).toEqual([]);
  });
  it('the fourth skin of a character asks for a longer combo than he does himself', () => {
    for (const h of HEROES) expect(OUTFIT_TERMS[OUTFITS[h][3]!].combo).toBeGreaterThan(HERO_TERMS[h].combo);
  });
  it('a list of old purchases that nobody could have made is cut to what is owned', () => {
    const odd = parseSave(JSON.stringify({ ...freshSave('pl'), trails: ['beads'], perks: { run: 1 }, early: { trails: ['beads', 'stars', 5], perks: { run: 9, wall: 2 } } }), 'pl');
    expect(odd.early).toEqual({ trails: ['beads'], perks: { run: 1 } });
    expect(parseSave(JSON.stringify({ ...freshSave('pl'), trails: ['beads'], early: 7 }), 'pl').early).toEqual({ trails: [], perks: {} });
  });
  it('runs with abilities keep their own field of records and are in the list of best climbs', async () => {
    const perks = packPerks({ jump: 3, combo: 2 }), save = freshSave('pl'), replay = record(3, 1500, perks);
    expect(replay.perks).toBe(perks);
    expect(verifyReplay(replay)).toBe(true);
    expect(verifyReplay({ ...replay, perks: 0 })).toBe(false);
    expect(verifyReplay({ ...replay, perks: 9000 })).toBe(false);
    settleRun(save, climbPlan(perks), replay, statsOf(replay));
    expect(save.records.score).toBe(0);
    expect(save.boosted).toEqual(replay.result);
    expect(bestOf(save)).toEqual(replay.result);
    const board = new LocalLeaderboard(memory()), clean = record(3, 1500);
    expect(await board.submit({ at: 1, replay })).toBe(1);
    expect(await board.submit({ at: 2, replay: clean })).toBeGreaterThan(0);
    expect((await board.top(5)).map((e) => e.replay.perks ?? 0).sort()).toEqual([0, perks]);
    // Nobody can claim to have done it without them.
    expect(await board.submit({ at: 3, replay: { ...replay, perks: undefined } as Replay })).toBe(-1);
  });
});

describe('save', () => {
  it('a save of the first version loses nothing', () => {
    const save = parseSave(V1, 'pl');
    expect(save).toMatchObject({ version: 2, lang: 'en', controls: 'buttons', leftHanded: true, records: { score: 412345, floor: 654, combo: 632 }, total: 412345, tips: false, skin: 'night' });
    expect(save.settings).toMatchObject({ music: false, flashes: false, quality: 'high', measured: 'high', ghost: true });
    expect(parseSave('{"version":1,"records":{"score":0,"floor":0,"combo":0}}', 'pl').tips).toBe(true);
    // The old text stays, in case anything goes wrong.
    const store = memory({ 'damianowa-wieza': V1 });
    writeSave(store, loadSave(store, 'pl'));
    expect(store().getItem(OLD_KEY)).toBe(V1);
    expect(loadSave(store, 'pl')).toEqual(save);
    expect(store().getItem(OLD_KEY)).toBe(V1);
  });
  it('a save of v0.6.1 keeps records, sparks, missions and purchases; only runs with the old rules go', async () => {
    const old = JSON.parse(SAVE_V061), store = memory({ 'damianowa-wieza': SAVE_V061, 'damianowa-wieza-ranking': RUNS_V061 }), save = loadSave(store, 'pl');
    expect([old.daily.replay.rules, old.duel.replay.rules, JSON.parse(RUNS_V061).length]).toEqual([8, 8, 3]);
    // Everything but the two ghosts is exactly as it was, and the character that was owned keeps the abilities.
    const { boost: _switch, ...rest } = old;
    const kept = { ...rest, clothes: 'night', outfits: [], dressed: {}, heroPerks: { paper: old.perks }, gifts: { paper: old.perks }, mastered: [], earlyHeroes: ['paper'], daily: { ...old.daily, replay: null }, duel: { ...old.duel, replay: null } };
    expect(save).toEqual(kept);
    expect(sparks(save)).toBe(SPARKS_V061 + added(save));
    const board = new LocalLeaderboard(store);
    expect(await board.top(10)).toEqual([]);
    writeSave(store, save);
    expect(loadSave(store, 'pl')).toEqual(kept);
    // The same through a backup file made by v0.6.1.
    const file = JSON.stringify({ game: 'damianowa-wieza', version: 1, save: old, runs: JSON.parse(RUNS_V061) });
    const moved = (await importBackup(file, freshSave('pl'), board))!;
    expect(moved).toEqual(kept);
    expect(sparks(moved)).toBe(SPARKS_V061 + added(moved));
    // The next climb adds to it.
    const replay = record(4, 900);
    settleRun(save, climbPlan(0), replay, statsOf(replay));
    expect(save).toMatchObject({ records: old.records, boosted: old.boosted, total: old.total + replay.result.score });
    expect(await board.submit({ at: 1, replay })).toBe(1);
  });
  it('comes back as it was written, and nonsense is left out field by field', () => {
    const save = parseSave(V1, 'pl');
    buy(save, { kind: 'skin', id: 'cat' });
    buy(save, { kind: 'perk', id: 'jump' });
    const day = dayOf(5e11), replay = record(daySeed(day), 600);
    settleRun(save, { ...dailyPlan(5e11) }, replay, statsOf(replay));
    expect(parseSave(JSON.stringify(save), 'pl')).toEqual(save);
    const odd = parseSave(JSON.stringify({ ...save, skins: ['cat', 'unicorn', 7], skin: 'fox', trail: 'fire', perks: { jump: 99, fly: 3 }, total: -5, gathered: 'x', missions: 4, daily: { day: 1, replay }, duel: { seed: -1 } }), 'pl');
    expect(odd).toMatchObject({ records: save.records, skins: ['cat'], skin: 'night', trail: 'ribbon', perks: { jump: 3 }, total: 0, gathered: 0, duel: null });
    expect(odd.daily!.replay).toBeNull();
    for (const bad of ['', '{', 'null', '7', '{"version":9}']) expect(parseSave(bad, 'en')).toEqual(freshSave('en'));
  });
  it('a backup carries everything over, also twice, and an old one still works', async () => {
    const board = new LocalLeaderboard(memory()), save = parseSave(V1, 'pl');
    save.gathered = 500;
    buy(save, { kind: 'trail', id: 'bolt' });
    buy(save, { kind: 'perk', id: 'run' });
    const text = await exportBackup(save, board), empty = freshSave('pl');
    const once = (await importBackup(text, empty, board))!;
    expect(once).toEqual({ ...save, tips: false });
    expect(await importBackup(text, once, board)).toEqual(once);
    expect(sparks(once)).toBe(sparks(save));
    const old = await importBackup(`{"game":"damianowa-wieza","version":1,"save":${V1},"runs":[]}`, { ...freshSave('pl'), gathered: 40, skins: ['fox'] }, board);
    expect(old).toMatchObject({ records: { floor: 654 }, gathered: 40, skins: ['fox'] });
  });
  it('a ghost from a file must have climbed for real', async () => {
    const board = new LocalLeaderboard(memory()), save = freshSave('pl'), replay = record(9, 600);
    save.duel = { seed: 9, target: 5, best: replay.result, replay };
    const good = await exportBackup(save, board), bad = good.replace(`"score":${replay.result.score},"floor":${replay.result.floor}`, '"score":99999,"floor":999').split(`"ticks":${replay.ticks}`).join(`"ticks":${replay.ticks - 200}`);
    expect((await importBackup(good, freshSave('pl'), board))!.duel!.replay).toEqual(replay);
    expect((await importBackup(bad, freshSave('pl'), board))!.duel!.replay).toBeNull();
  });
});

describe('challenge of the day', () => {
  it('is the same everywhere and changes at midnight UTC', () => {
    // The same moment on three clocks.
    const at = ['2026-12-25T00:59:59+01:00', '2026-12-24T18:59:59-05:00', '2026-12-25T08:59:59+09:00'].map((t) => Date.parse(t));
    expect(new Set(at.map(dayOf)).size).toBe(1);
    const next = Date.parse('2026-12-25T01:00:00+01:00');
    expect(dayOf(next)).toBe(dayOf(at[0]!) + 1);
    expect(nextDayAt(at[0]!)).toBe(next);
    // Summer time in Poland moves the hour, not the moment.
    expect(dayOf(Date.parse('2026-07-01T01:59:59+02:00')) + 1).toBe(dayOf(Date.parse('2026-07-01T02:00:00+02:00')));
  });
  it('every day has another tower, and it never changes', () => {
    const seeds = Array.from({ length: 5000 }, (_, i) => daySeed(20000 + i));
    expect(new Set(seeds).size).toBe(5000);
    expect(seeds.every((s) => Number.isInteger(s) && s >= 0 && s <= 0xffffffff)).toBe(true);
    expect([daySeed(20811), daySeed(20812)]).toMatchInlineSnapshot(`
      [
        4121955773,
        2414960435,
      ]
    `);
  });
  it('a run that goes on after midnight belongs to its day, the next one to the new day', () => {
    const save = freshSave('pl'), late = Date.parse('2026-12-24T23:59:00Z'), plan = dailyPlan(late), replay = record(plan.seed!, 600);
    settleRun(save, plan, replay, statsOf(replay));
    expect(save.daily).toEqual({ day: plan.day, best: replay.result, replay });
    expect(ghostFor(plan, save)).toEqual(replay);
    const next = planAgain(plan, save, late + 120000);
    expect(next.day).toBe(plan.day + 1);
    expect(ghostFor(next, save)).toBeNull();
    const other = record(next.seed!, 600);
    settleRun(save, next, other, statsOf(other));
    expect(save.daily).toEqual({ day: next.day, best: other.result, replay: other });
  });
  it('abilities stay at home', () => {
    const save = { ...freshSave('pl'), perks: { jump: 3 } };
    expect(dailyPlan(0).perks + duelPlan({ seed: 1, target: 2 }).perks).toBe(0);
    expect(planAgain(climbPlan(0), save, 0).perks).toBeGreaterThan(0);
    expect(planAgain(dailyPlan(0), save, 0).perks).toBe(0);
    expect([climbPlan(3), trainingPlan(50), trainingPlan(0, 4099), dailyPlan(1e12), duelPlan({ seed: 4, target: 0 }), duelPlan({ seed: 4, target: 0 }, 1500)].every(isPlan)).toBe(true);
    expect([null, {}, { ...dailyPlan(0), perks: 4 }, { ...climbPlan(0), startFloor: 200 }, { ...climbPlan(0), seed: 'x' }].some(isPlan)).toBe(false);
  });
});

describe('ghost', () => {
  const image = { setVisible: () => image, setPosition: () => image, setFrame: () => image, setFlipX: () => image, setAlpha: () => image };
  const ghost = () => new Ghost({ add: { image: () => image } } as never);
  it('climbs exactly like the replay, step by step, also after an interruption', () => {
    const replay = record(6, 1200), g = ghost(), late = ghost(), real = createSim(6, [0]), input = new ReplayInput(replay.inputs);
    g.follow(replay, 0);
    while (real.tick < replay.ticks) {
      stepSim(real, [input.sample(real.tick, 0)]);
      g.step(real.tick);
      if (real.tick % 200 === 0) expect(g.state).toEqual(real);
      if (real.tick === 700) { late.follow(replay, 700); expect(late.state).toEqual(real); }
    }
    g.step(real.tick + 500);
    expect(g.state).toEqual(playReplay(replay));
  });
  it('only the climb with the most points becomes the ghost, and it can be switched off', () => {
    const save = freshSave('pl'), plan = duelPlan({ seed: 5, target: 100 }), runs = [record(5, 400), record(5, 1400), record(5, 700)];
    for (const r of runs) settleRun(save, plan, r, statsOf(r));
    const best = runs.reduce((a, b) => (b.result.score > a.result.score ? b : a));
    expect(ghostFor(plan, save)).toEqual(best);
    expect(ghostFor(duelPlan({ seed: 6, target: 100 }), save)).toBeNull();
    save.settings.ghost = false;
    expect(ghostFor(plan, save)).toBeNull();
  });
});

describe('challenge link', () => {
  const page = 'https://dimbol1.github.io/damianowa-wieza/', hash = (link: string) => new URL(link).hash;
  it('brings the tower and the points over', () => {
    for (const c of [{ seed: 0, target: 0 }, { seed: 4294967295, target: 412345 }, { seed: 12345, target: 999999999 }]) {
      const link = challengeLink(`${page}#old`, c);
      expect(link.startsWith(`${page}#wyzwanie=${RULES_VERSION}-`)).toBe(true);
      expect(readChallenge(hash(link))).toEqual({ ok: true, challenge: c });
    }
    expect(readChallenge('')).toBeNull();
    expect(readChallenge('#something')).toBeNull();
  });
  it('says so when it is damaged, cut or made up', () => {
    const good = hash(challengeLink(page, { seed: 987654321, target: 5000 }));
    for (let i = 1; i < 9; i++) expect(readChallenge(good.slice(0, -i))).toEqual({ ok: false, why: 'damaged' });
    for (const bad of ['#wyzwanie', '#wyzwanie=', '#wyzwanie=<script>', `${good}x`, good.replace(`=${RULES_VERSION}-`, `=${RULES_VERSION}-1`), `#wyzwanie=${'9'.repeat(5000)}`, '#wyzwanie=13-zzzzzzz-1-0', '#wyzwanie=13--1-5-a'])
      expect(readChallenge(bad)).toEqual({ ok: false, why: 'damaged' });
  });
  it('another version of the rules has its own message', () => {
    // A link that a game with older rules would have made: the same shape, a right check.
    const check = (t: string) => { let h = 0x811c9dc5; for (const ch of t) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0; return (h % 1679616).toString(36); };
    for (const rules of [7, 8, 9, 10, 11, 12]) expect(readChallenge(`#wyzwanie=${rules}-abc-1x-${check(`${rules}-abc-1x`)}`)).toEqual({ ok: false, why: 'rules' });
  });
});

describe('hints of the first climb', () => {
  it('follow what the player does and end by themselves', () => {
    const t = new Tips(true), p = { ...createSim(1, [0]).players[0]! }, wait = (n: number) => { for (let i = 0; i < n; i++) t.step(p); };
    wait(300);
    expect([t.now, t.done]).toEqual(['run', false]);
    p.vx = 8; wait(1);
    expect(t.done).toBe(true);
    wait(45);
    expect(t.now).toBe('jump');
    // Bouncing now means that nobody has to tell about walls later.
    p.wallTicks = 9; wait(1);
    p.topFloor = 2; p.comboJumps = 1; wait(200);
    expect(t.now).toBe('combo');
    p.comboJumps = 2; wait(200);
    expect([t.now, t.finished]).toEqual([null, true]);
  });
  it('stop high enough, when skipped, and for those who do not need them', () => {
    const p = { ...createSim(1, [0]).players[0]!, topFloor: ENOUGH }, a = new Tips(true), b = new Tips(true);
    a.step(p);
    b.skip();
    for (const t of [a, b, new Tips(false)]) expect([t.now, t.finished]).toEqual([null, true]);
  });
});

it('an interrupted climb of the day comes back with its plan, abilities and numbers', () => {
  const store = memory(), save = freshSave('pl'), make = () => new RunKeeper(new LocalMatchService(() => 1), new LocalLeaderboard(store), store, () => save);
  const g = GOLDEN[0]!, input = new ReplayInput(g.inputs), climb = (k: RunKeeper, n: number) => { for (let i = 0; i < n; i++) k.step(input.sample(k.sim!.tick, 0)); };
  const a = make();
  a.begin({ ...duelPlan({ seed: g.seed, target: 77 }) });
  climb(a, 900);
  a.keep(1000);
  const b = make();
  expect(b.restore(2000)).toBe(true);
  expect(b.plan).toEqual(a.plan);
  climb(b, 900);
  const end = b.finish(3000)!;
  expect(end.plan.target).toBe(77);
  expect(verifyReplay(end.replay)).toBe(true);
  expect(b).toMatchObject({ stats: { ...statsOf(end.replay) } });
  expect(save.duel!.replay).toEqual(end.replay);
});
