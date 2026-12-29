/**
 * How sparks come in from the very first climb: a bot plays, is paid by the real rules and buys abilities and characters.
 * npx rolldown tools/economy.ts --platform node --file /tmp/economy.mjs && node /tmp/economy.mjs learner 1 120
 */
import { play, type Skill } from '../tests/bot';
import { createSim, stepSim } from '../src/core/simulation';
import { PERKS } from '../src/core/perks';
import { HEROES } from '../src/core/powers';
import { climbPlan, dailyPlan } from '../src/meta/plans';
import { BONUS, settleRun } from '../src/meta/progress';
import { RunStats } from '../src/meta/stats';
import { InputLog, makeReplay } from '../src/services/replay';
import { bestOf, freshSave } from '../src/meta/save';
import { buy, canBuy, packedPerks, sparks, termsOf, wornHero, type Item } from '../src/meta/shop';

const [who = 'learner', from = '1', games = '120'] = process.argv.slice(2), PER_DAY = 8, DAY = 20800;
const BEGINNER: Skill = { jitter: 5, lag: 9, reach: 3 }, MIDDLE: Skill = { jitter: 3, lag: 6, reach: 4 }, AVERAGE: Skill = { jitter: 2, lag: 4, reach: 4 };
/** First climbs of somebody who has never played: he often misses. */
const NEW: Skill = { jitter: 12, lag: 16, reach: 2 };
const skill = (game: number): Skill => (who === 'new' ? NEW : who === 'beginner' ? BEGINNER : who === 'average' ? AVERAGE : game < 6 ? NEW : game < 20 ? BEGINNER : game < 60 ? MIDDLE : AVERAGE);
const save = freshSave('pl'), got = { height: 0, combo: 0, missions: 0, achievements: 0, bonuses: 0 }, bought: { game: number; minutes: number; item: string }[] = [], marks: object[] = [];
let minutes = 0, earned = 0;
const sum = (l: readonly { reward: number }[]) => l.reduce((n, x) => n + x.reward, 0);

/** The climb, and once more step by step for what missions count. */
function climb(seed: number, perks: number, how: Skill) {
  const log = new InputLog(), pressed: number[] = [], sim = play(seed, how, 40 * 3600, (buttons) => { log.add({ tick: pressed.length, playerId: 0, buttons }); pressed.push(buttons); }, perks);
  const again = createSim(seed, [0], 0, perks), stats = new RunStats(again.seed, again.players[0]!);
  pressed.forEach((buttons, tick) => { stepSim(again, [{ tick, playerId: 0, buttons }]); stats.step(again.players[0]!); });
  return { replay: makeReplay(sim, log), stats, ticks: sim.tick };
}

function shop(game: number): void {
  for (;;) {
    const next = HEROES.find((h) => !save.skins.includes(h)), hero: Item | null = next ? { kind: 'skin', id: next } : null, worn = wornHero(save);
    const useful: Item[] = [...PERKS.map((id): Item => ({ kind: 'perk', id, ...(worn ? { hero: worn } : {}) })), { kind: 'master', id: worn ?? 'night' }];
    let item: Item | undefined;
    // Whoever can already have the next character saves for him.
    const state = hero ? canBuy(save, hero) : 'have';
    if (state === 'ok') item = hero!;
    else if (state !== 'sparks') item = useful.filter((x) => canBuy(save, x) === 'ok').sort((a, b) => termsOf(save, a)!.price - termsOf(save, b)!.price)[0];
    if (!item) return;
    buy(save, item);
    bought.push({ game, minutes: Math.round(minutes), item: `${item.id}${item.kind === 'master' ? '*' : ''}${item.kind === 'perk' ? (worn ? `(${worn})` : '') : ''}` });
  }
}
for (let g = 0; g < Number(games); g++) {
  const day = DAY + Math.floor(g / PER_DAY), daily = g % PER_DAY === 1, plan = daily ? dailyPlan(day * 86_400_000) : climbPlan(packedPerks(save)), seed = daily ? plan.seed! : Number(from) * 100_003 + g * 7919;
  const { replay, stats, ticks } = climb(seed, plan.perks, skill(g));
  const r = settleRun(save, plan, replay, stats, day);
  minutes += ticks / 3600;
  earned += r.sparks;
  got.height += r.height; got.combo += r.combo; got.missions += sum(r.missions); got.achievements += sum(r.achievements); got.bonuses += r.bonuses.reduce((n, b) => n + BONUS[b], 0);
  shop(g + 1);
  if ([1, 2, 3, 5, 10, 20, 40, 80, 120, 200].includes(g + 1)) marks.push({ game: g + 1, minutes: Math.round(minutes * 10) / 10, earned, purse: sparks(save), floor: bestOf(save).floor, best: bestOf(save).combo, total: save.total, ...got });
}
console.log(JSON.stringify({ who, from, marks, bought }));
