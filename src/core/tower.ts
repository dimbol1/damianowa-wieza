import { TOWER } from './config';
import { Rng } from './rng';

export interface Platform { left: number; right: number }

const HALF_J = 0.5;
const NARROWEST = 3.5;
/** A full-width floor to catch a breath and build up speed. */
export const REST_EVERY = 25;

export const floorY = (floor: number): number => floor * TOWER.floorGap;

/**
 * TEMPORARY test tower: every floor depends only on the seed and its number, so the tower has no end
 * and nothing has to be stored. Stage 2 replaces it with the difficulty generator.
 */
export function platformAt(seed: number, floor: number): Platform {
  if (floor % REST_EVERY === 0) return { left: 0, right: TOWER.width };
  const rng = new Rng(seed ^ Math.imul(floor, 0x9e3779b1));
  const width = NARROWEST + rng.int(5) * HALF_J;
  const left = rng.int((TOWER.width - width) / HALF_J + 1) * HALF_J;
  return { left, right: left + width };
}
