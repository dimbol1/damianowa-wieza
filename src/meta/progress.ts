import { comboTier, type RunResult } from '../core/combo';
import type { Replay } from '../services/replay';
import { isReached, ACHIEVEMENTS, type Achievement } from './achievements';
import { settleMissions, type Mission } from './missions';
import type { Plan } from './plans';
import { bestOf, betterRecords, noRecords, type SaveData, type TowerBest } from './save';
import type { RunStats } from './stats';

/** What one run brought. `sparks`: all of them together. */
export interface Rewards { sparks: number; missions: Mission[]; achievements: Achievement[] }

const FLOORS_PER_SPARK = 10, SPARKS_PER_TIER = 5;
export const runSparks = (r: RunResult): number => Math.floor(r.floor / FLOORS_PER_SPARK) + comboTier(r.combo) * SPARKS_PER_TIER;

/** Same tower, one more climb. */
function better(old: TowerBest | null, replay: Replay): TowerBest {
  const before = old?.best ?? noRecords();
  return { best: betterRecords(before, replay.result), replay: !old?.replay || replay.result.score > old.replay.result.score ? replay : old.replay };
}

/** Writes a finished run into the save: records, the tower of the day, missions, sparks. Training never comes here. */
export function settleRun(save: SaveData, plan: Plan, replay: Replay, stats: RunStats): Rewards {
  const { result } = replay, before = bestOf(save);
  if (replay.perks) save.boosted = betterRecords(save.boosted, result);
  else save.records = betterRecords(save.records, result);
  if (plan.mode === 'daily') save.daily = { day: plan.day, ...better(save.daily?.day === plan.day ? save.daily : null, replay) };
  if (plan.mode === 'duel') save.duel = { seed: replay.seed, target: plan.target, ...better(save.duel?.seed === replay.seed ? save.duel : null, replay) };
  save.total += result.score;
  const missions = settleMissions(save.missions, result, stats), after = bestOf(save);
  const achievements = ACHIEVEMENTS.filter((a) => isReached(a, after) && !isReached(a, before));
  const gathered = runSparks(result) + missions.reduce((n, m) => n + m.reward, 0);
  save.gathered += gathered;
  return { sparks: gathered + achievements.reduce((n, a) => n + a.reward, 0), missions, achievements };
}
