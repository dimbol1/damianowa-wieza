import { reached } from '../src/meta/achievements';
import type { SaveData } from '../src/meta/save';
import { sparks } from '../src/meta/shop';

/** Achievements of before v0.9.5: all others came later and only ever add to what an old save had. */
const OLD = new Set(['zone-1', 'zone-2', 'zone-3', 'zone-4', 'zone-5', 'zone-6', 'zone-7', 'zone-8', 'zone-9', 'combo-10', 'combo-20', 'combo-35', 'combo-50', 'combo-75', 'combo-100', 'combo-150', 'combo-200', 'combo-500',
  'floor-25', 'floor-100', 'floor-250', 'floor-500', 'floor-1000', 'floor-1500']);
export const added = (save: SaveData): number => reached(save).filter((a) => !OLD.has(a.id)).reduce((n, a) => n + a.reward, 0);
/** The purse without them: what things cost and what a climb brings is counted exactly as before. */
export const net = (save: SaveData): number => sparks(save) - added(save);
