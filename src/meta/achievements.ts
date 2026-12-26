import type { RunResult } from '../core/combo';
import { COMBO, ZONES } from '../core/config';

export interface Achievement { id: string; kind: 'zone' | 'combo' | 'floor'; /** Zone number for `zone`, otherwise what must be reached. */ at: number; reward: number }

const list = (kind: Achievement['kind'], pairs: readonly (readonly [number, number])[]): Achievement[] => pairs.map(([at, reward]) => ({ id: `${kind}-${at}`, kind, at, reward }));

/** They follow from the records, and records never fall, so they need no place in the save and old records count at once. */
export const ACHIEVEMENTS: readonly Achievement[] = [
  ...list('zone', [[1, 10], [2, 20], [3, 30], [4, 50], [5, 80], [6, 120], [7, 200], [8, 500], [9, 1000]]),
  ...list('combo', [...COMBO.tiers.map((at, i) => [at, [10, 15, 20, 30, 50, 80, 120, 200][i]!] as const), [500, 300]]),
  ...list('floor', [[25, 5], [100, 20], [250, 40], [500, 100], [1000, 300], [1500, 500]]),
];

export function isReached(a: Achievement, best: RunResult): boolean {
  return a.kind === 'combo' ? best.combo >= a.at : best.floor >= (a.kind === 'zone' ? ZONES[a.at]! : a.at);
}
export const reached = (best: RunResult): Achievement[] => ACHIEVEMENTS.filter((a) => isReached(a, best));
