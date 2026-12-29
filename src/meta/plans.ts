import { isPerks } from '../core/perks';
import type { Replay } from '../services/replay';
import { dayOf, daySeed } from './day';
import type { Challenge } from './link';
import { duelOn, type SaveData } from './save';
import { packedPerks } from './shop';

/** `climb`: a new tower. `training`: from a chosen floor, counts for nothing. `daily`: the tower of the day. `duel`: a tower with points to beat. */
export type Mode = 'climb' | 'training' | 'daily' | 'duel';
/** How a run begins, and what it is for. Everything here survives an interruption. */
export interface Plan { mode: Mode; startFloor: number; /** null: a new tower. */ seed: number | null; perks: number; day: number; target: number }

const plan = (mode: Mode, more: Partial<Plan> = {}): Plan => ({ mode, startFloor: 0, seed: null, perks: 0, day: 0, target: 0, ...more });
export const climbPlan = (perks: number): Plan => plan('climb', { perks });
export const trainingPlan = (startFloor: number, perks = 0): Plan => plan('training', { startFloor, perks });
/** Everybody has the same chances here, so there are no abilities. The same in a duel with somebody else. */
export const dailyPlan = (now: number): Plan => plan('daily', { day: dayOf(now), seed: daySeed(dayOf(now)) });
/** `perks`: only for an own climb, which is climbed again with the abilities it had. */
export const duelPlan = ({ seed, target }: Challenge, perks = 0): Plan => plan('duel', { seed, target, perks });

/** "Play again": the same kind of run. After midnight it is the tower of the new day. */
export function planAgain(old: Plan, save: SaveData, now: number): Plan {
  return old.mode === 'climb' ? climbPlan(packedPerks(save)) : old.mode === 'daily' ? dailyPlan(now) : old;
}

/** The best own climb on this tower, if there is one. */
export function ghostFor(p: Plan, save: SaveData): Replay | null {
  if (!save.settings.ghost) return null;
  if (p.mode === 'daily') return save.daily?.day === p.day ? save.daily.replay : null;
  if (p.mode === 'duel') return duelOn(save, p.seed, p.perks)?.replay ?? null;
  return null;
}

const MODES: readonly unknown[] = ['climb', 'training', 'daily', 'duel'];
export function isPlan(v: unknown): v is Plan {
  const p = v as Partial<Plan> | null;
  return !!p && MODES.includes(p.mode) && isPerks(p.perks) && [p.startFloor, p.day, p.target].every((n) => Number.isSafeInteger(n) && n! >= 0)
    && (p.seed === null || Number.isSafeInteger(p.seed)) && (p.mode !== 'daily' || p.perks === 0) && (p.mode === 'training' || p.startFloor === 0);
}
