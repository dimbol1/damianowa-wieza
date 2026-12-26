import { comboTier, type RunResult } from '../core/combo';
import type { Replay } from '../services/replay';
import { isReached, ACHIEVEMENTS, type Achievement } from './achievements';
import { settleMissions, type Mission } from './missions';
import type { Plan } from './plans';
import { bestOf, betterRecords, noRecords, type SaveData, type TowerBest } from './save';
import type { RunStats } from './stats';

/** Extra sparks: the first finished climb of a day, the first one on the tower of the day, a new best score. */
export const BONUS = { day: 50, challenge: 50, record: 50 } as const;
export type BonusKind = keyof typeof BONUS;

/** What one run brought. `sparks`: all of them together. `height`, `combo`: for the climb itself. */
export interface Rewards { sparks: number; height: number; combo: number; missions: Mission[]; achievements: Achievement[]; bonuses: BonusKind[] }
export const noRewards = (): Rewards => ({ sparks: 0, height: 0, combo: 0, missions: [], achievements: [], bonuses: [] });

const FLOORS_PER_SPARK = 5;
/** For every threshold of the longest combo, one after another: a long combo brings all of them, 230. */
const TIER_SPARKS = [5, 10, 15, 20, 30, 40, 50, 60] as const;
export const heightSparks = (r: RunResult): number => Math.floor(r.floor / FLOORS_PER_SPARK);
export const comboSparks = (r: RunResult): number => TIER_SPARKS.slice(0, comboTier(r.combo)).reduce((sum, n) => sum + n, 0);
export const runSparks = (r: RunResult): number => heightSparks(r) + comboSparks(r);

/**
 * Every bonus is paid once. The save keeps the last day that was paid, and only a later day pays again: a clock that was turned
 * back, a page loaded anew and a backup, which brings the later day of both, change nothing. A record must be beaten to count.
 */
function settleBonuses(save: SaveData, plan: Plan, score: number, before: number, day: number): BonusKind[] {
  const paid = save.bonus ?? { day: 0, challenge: 0 }, out: BonusKind[] = [];
  if (day > paid.day) out.push('day');
  if (day && plan.mode === 'daily' && plan.day > paid.challenge) out.push('challenge');
  if (before > 0 && score > before) out.push('record');
  if (out.some((b) => b !== 'record')) save.bonus = { day: Math.max(paid.day, day), challenge: out.includes('challenge') ? plan.day : paid.challenge };
  return out;
}

/** Same tower, one more climb. */
function better(old: TowerBest | null, replay: Replay): TowerBest {
  const before = old?.best ?? noRecords();
  return { best: betterRecords(before, replay.result), replay: !old?.replay || replay.result.score > old.replay.result.score ? replay : old.replay };
}

/**
 * Writes a finished run into the save: records, the tower of the day, missions, sparks. Training never comes here.
 * `day`: today, 0 for a climb that was left and not finished: it brings no bonus for the day.
 */
export function settleRun(save: SaveData, plan: Plan, replay: Replay, stats: RunStats, day = 0): Rewards {
  const { result } = replay, before = bestOf(save), best = (replay.perks ? save.boosted : save.records).score;
  if (replay.perks) save.boosted = betterRecords(save.boosted, result);
  else save.records = betterRecords(save.records, result);
  if (plan.mode === 'daily') save.daily = { day: plan.day, ...better(save.daily?.day === plan.day ? save.daily : null, replay) };
  if (plan.mode === 'duel') save.duel = { seed: replay.seed, target: plan.target, ...better(save.duel?.seed === replay.seed ? save.duel : null, replay) };
  save.total += result.score;
  const missions = settleMissions(save.missions, result, stats), after = bestOf(save);
  const achievements = ACHIEVEMENTS.filter((a) => isReached(a, after) && !isReached(a, before));
  const bonuses = settleBonuses(save, plan, result.score, best, day);
  const gathered = runSparks(result) + missions.reduce((n, m) => n + m.reward, 0) + bonuses.reduce((n, b) => n + BONUS[b], 0);
  save.gathered += gathered;
  return { sparks: gathered + achievements.reduce((n, a) => n + a.reward, 0), height: heightSparks(result), combo: comboSparks(result), missions, achievements, bonuses };
}
