import { RULES_VERSION } from '../core/config';
import { PLAYER_KEYS, type SimState } from '../core/simulation';
import { isInputLog } from '../services/replay';
import type { TextStore } from './save';

/** A run interrupted by the phone closing or reloading the page. */
export interface OpenRun { sim: SimState; startFloor: number; inputs: string }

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
    const raw = JSON.parse(store().getItem(KEY) || 'null') as (Partial<OpenRun> & { rules?: number; at?: number }) | null;
    if (!raw?.sim || raw.rules !== RULES_VERSION || typeof raw.at !== 'number'
      || !Number.isInteger(raw.startFloor) || !isInputLog(raw.inputs)) return null;
    const age = now - raw.at;
    const { tick, seed, rng, players } = raw.sim;
    const valid = [tick, seed, rng].every(Number.isInteger) && Array.isArray(players) && players.length > 0
      && players.every((p) => PLAYER_KEYS.every((key) => Number.isFinite(p[key])) && Number.isInteger(p.floor));
    return valid && age >= 0 && age < MAX_AGE_MS ? { sim: raw.sim, startFloor: raw.startFloor!, inputs: raw.inputs } : null;
  } catch {
    return null;
  }
}
