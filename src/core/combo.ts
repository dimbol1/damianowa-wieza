import { COMBO, POINTS_PER_FLOOR, STEP_HZ } from './config';
import type { PlayerState } from './simulation';

export const COMBO_TICKS = COMBO.timeS * STEP_HZ;

/** What a run is worth. A combo that is still running counts too. */
export interface RunResult { score: number; floor: number; combo: number }

/** 0 below the first threshold, then 1, 2, 3... */
export function comboTier(floors: number): number {
  let tier = 0;
  for (const from of COMBO.tiers) if (floors >= from) tier++;
  return tier;
}

const counted = (p: PlayerState): number => (p.comboJumps >= COMBO.minJumps ? p.comboFloors : 0);

export function resultOf(p: PlayerState): RunResult {
  const open = counted(p);
  return {
    score: p.topFloor * POINTS_PER_FLOOR + p.bonus + open * open,
    floor: p.topFloor,
    combo: Math.max(p.bestCombo, open),
  };
}

export function finishCombo(p: PlayerState): void {
  const floors = counted(p);
  p.bonus += floors * floors;
  p.bestCombo = Math.max(p.bestCombo, floors);
  p.comboFloors = 0;
  p.comboJumps = 0;
  p.comboTicks = 0;
}

/** The bar also runs in the air. */
export function countDown(p: PlayerState): void {
  if (p.comboTicks > 0 && --p.comboTicks === 0) finishCombo(p);
}

export function landedOn(p: PlayerState, floor: number): void {
  const gained = floor - p.lastFloor;
  p.lastFloor = floor;
  if (gained < COMBO.minFloors) { finishCombo(p); return; }
  p.comboFloors += gained;
  p.comboJumps++;
  p.comboTicks = COMBO_TICKS;
}
