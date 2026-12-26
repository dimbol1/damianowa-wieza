import { ZONES } from '../core/config';
import { zoneIndex } from '../core/tower';
import { bestOf, type SaveData } from './save';

/** What the start screen says above the button. Only real numbers of this player. */
export type Aim = { kind: 'new' } | { kind: 'next'; floors: number } | { kind: 'best'; floor: number; zone: number };

/** Nobody climbed yet: a question. A zone still hidden: how far it is. Everything seen: the record. */
export function aimOf(save: SaveData): Aim {
  const { floor } = bestOf(save), zone = zoneIndex(floor), next = ZONES[zone + 1];
  if (floor === 0) return { kind: 'new' };
  return next === undefined ? { kind: 'best', floor, zone } : { kind: 'next', floors: next - floor };
}
