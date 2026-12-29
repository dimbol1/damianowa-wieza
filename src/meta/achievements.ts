import { COMBO, ZONES } from '../core/config';
import { PERK_LEVELS, PERKS } from '../core/perks';
import { HEROES } from '../core/powers';
import { isHero } from './looks';
import { ACTIVE } from './missions';
import { bestOf, type SaveData } from './save';

/** In one climb: the first four. Over all of them: the rest. */
export type AchievementKind = 'zone' | 'floor' | 'combo' | 'score' | 'points' | 'missions' | 'heroes' | 'skins' | 'trails' | 'kit' | 'masters';
export interface Achievement { id: string; kind: AchievementKind; /** Zone number for `zone`, otherwise what must be reached. */ at: number; reward: number }

const list = (kind: AchievementKind, pairs: readonly (readonly [number, number])[]): Achievement[] => pairs.map(([at, reward]) => ({ id: `${kind}-${at}`, kind, at, reward }));

/**
 * They follow from what the save holds anyway: records, sums and things owned. None of these ever falls, so achievements need
 * no place in the save, old saves count at once and nothing is paid twice.
 */
export const ACHIEVEMENTS: readonly Achievement[] = [
  ...list('zone', [[1, 10], [2, 20], [3, 30], [4, 50], [5, 80], [6, 120], [7, 200], [8, 500], [9, 1000]]),
  ...list('floor', [[25, 5], [100, 20], [250, 40], [500, 100], [1000, 300], [1500, 500], [2000, 700], [3000, 1200], [5000, 2000]]),
  ...list('combo', [...COMBO.tiers.map((at, i) => [at, [10, 15, 20, 30, 50, 80, 120, 200][i]!] as const), [500, 300], [1000, 500], [1500, 800]]),
  ...list('score', [[1000, 10], [10000, 30], [100000, 100], [500000, 250], [1000000, 500], [5000000, 1000]]),
  ...list('points', [[50000, 40], [1000000, 150], [10000000, 400], [50000000, 1000]]),
  ...list('missions', [[5, 30], [15, 80], [30, 200], [60, 400]]),
  ...list('heroes', [[1, 150], [2, 300], [4, 1000]]),
  ...list('skins', [[1, 20], [5, 100], [15, 400], [25, 1500]]),
  ...list('trails', [[1, 30], [5, 300]]),
  ...list('kit', [[1, 500]]),
  ...list('masters', [[1, 200], [5, 1000]]),
];
/** How they stand in the list. */
export const GROUPS: readonly (readonly AchievementKind[])[] = [['zone', 'floor'], ['combo', 'score', 'points'], ['missions', 'heroes', 'skins', 'trails', 'kit', 'masters']];

const complete = (levels: SaveData['perks'] | undefined): boolean => PERKS.every((p) => (levels?.[p] ?? 0) >= PERK_LEVELS);
/** How far the player is, in the unit of `at`. For a zone: the floor. */
export function standing(kind: AchievementKind, save: SaveData): number {
  switch (kind) {
    case 'zone': return bestOf(save).floor;
    case 'floor': case 'combo': case 'score': return bestOf(save)[kind];
    case 'points': return save.total;
    case 'missions': return save.missions.next - ACTIVE;
    case 'heroes': return save.skins.filter(isHero).length;
    case 'skins': return save.skins.filter((s) => !isHero(s)).length + save.outfits.length;
    case 'trails': return save.trails.length;
    // Everything on the highest level, for how many characters.
    case 'kit': return [save.perks, ...HEROES.map((h) => save.heroPerks[h])].filter(complete).length;
    case 'masters': return save.mastered.length;
  }
}
export const isReached = (a: Achievement, save: SaveData): boolean => standing(a.kind, save) >= (a.kind === 'zone' ? ZONES[a.at]! : a.at);
export const reached = (save: SaveData): Achievement[] => ACHIEVEMENTS.filter((a) => isReached(a, save));
/** What came since `before`, a list made by `reached`. */
export const reachedSince = (before: readonly Achievement[], save: SaveData): Achievement[] => reached(save).filter((a) => !before.includes(a));
