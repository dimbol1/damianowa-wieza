import { ALL_OUTFITS, isSkin, isTrail, type Dressed, type Skin, type TrailLook } from './looks';
import { parseDressed, type TextStore } from './save';
import type { Trial } from './shop';

/** The diagnostics and the test mode: what the player switched on stays on, also after the page was loaded again. */
export interface Bench { open: boolean; trial: Trial; /** What is worn in the test. */ skin: Skin | null; dressed: Dressed; trail: TrailLook | null }

/** The first name of the game, kept for good: under another key players would lose what they have. */
const KEY = 'damianowa-wieza-panel';
const TRIALS: readonly unknown[] = ['all', 'heroes'];

export function readBench(store: () => TextStore): Bench {
  const off: Bench = { open: false, trial: 'off', skin: null, dressed: {}, trail: null };
  try {
    const raw = JSON.parse(store().getItem(KEY) || 'null') as Partial<Bench> | null;
    if (raw?.open !== true) return off;
    return { open: true, trial: TRIALS.includes(raw.trial) ? raw.trial! : 'off', skin: isSkin(raw.skin) ? raw.skin : null, dressed: parseDressed(raw.dressed, ALL_OUTFITS), trail: isTrail(raw.trail) ? raw.trail : null };
  } catch {
    return off;
  }
}
export function writeBench(store: () => TextStore, bench: Bench): void {
  try {
    store().setItem(KEY, bench.open ? JSON.stringify(bench) : '');
  } catch {
    // Then it is simply gone after the next loading.
  }
}
