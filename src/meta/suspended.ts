import { RULES_VERSION } from '../core/config';
import { PLAYER_KEYS, type SimState } from '../core/simulation';
import { isPlan, trainingPlan, climbPlan, type Plan } from './plans';
import { isInputLog } from '../services/replay';
import type { TextStore } from './save';

/** A run interrupted by the phone closing or reloading the page. */
export interface OpenRun { sim: SimState; plan: Plan; inputs: string }

/** The first name of the game, kept for good: under another key players would lose what they have. */
const KEY = 'damianowa-wieza-run';
const MAX_AGE_MS = 60 * 60 * 1000;

export function storeRun(store: () => TextStore, run: OpenRun, now: number): void {
  try {
    store().setItem(KEY, JSON.stringify({ rules: RULES_VERSION, at: now, ...run }));
  } catch {
    // No storage: the run simply cannot be restored.
  }
}

export function clearRun(store: () => TextStore): void {
  try {
    store().setItem(KEY, '');
  } catch {
    // Nothing was stored either.
  }
}

export function restoreRun(store: () => TextStore, now: number): OpenRun | null {
  try {
    const raw = JSON.parse(store().getItem(KEY) || 'null') as (Partial<OpenRun> & { rules?: number; at?: number; startFloor?: number }) | null;
    if (!raw?.sim || raw.rules !== RULES_VERSION || typeof raw.at !== 'number'
      || !isInputLog(raw.inputs)) return null;
    // A run interrupted in v0.4.1 had only a floor to start from, and nobody had abilities.
    const plan = raw.plan ?? (raw.startFloor ? trainingPlan(raw.startFloor) : climbPlan(0));
    if (!isPlan(plan)) return null;
    const age = now - raw.at;
    const { tick, seed, rng, players } = raw.sim;
    if (Array.isArray(players)) for (const p of players) { p.perks ??= 0; p.rescues ??= 0; p.power ??= 0; }
    const valid = [tick, seed, rng].every(Number.isInteger) && Array.isArray(players) && players.length > 0
      && players.every((p) => PLAYER_KEYS.every((key) => Number.isFinite(p[key])) && Number.isInteger(p.floor));
    return valid && age >= 0 && age < MAX_AGE_MS ? { sim: raw.sim, plan, inputs: raw.inputs } : null;
  } catch {
    return null;
  }
}
