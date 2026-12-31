import { BOOST, COMBO, POINTS_PER_FLOOR } from './config';
import { Boost } from './events';
import { comboTicks } from './perks';
import { GOLEM, is, masters } from './powers';
import type { PlayerState } from './simulation';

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
  if (is(p, 'golem')) p.power = 0;
}

/** The bar also runs in the air. Only the clock of the owl loses every second step there. */
export function countDown(p: PlayerState, tick = 0): void {
  if (p.floor < 0 && tick % 2 === 1 && is(p, 'owl')) return;
  if (p.comboTicks > 0 && --p.comboTicks === 0) finishCombo(p);
}

export function landedOn(p: PlayerState, floor: number): void {
  const from = p.lastFloor, gained = floor - from;
  p.lastFloor = floor;
  // Thrown up after a fall: nobody has jumped here. A combo that was saved gets time for the next run-up.
  if (from < 0) { if (p.comboFloors > 0) p.comboTicks = comboTicks(p.perks); return; }
  if (gained < COMBO.minFloors) {
    // The golem may stumble three times in every combo, a master five times. The bar runs on.
    if (p.comboFloors > 0 && is(p, 'golem') && p.power < (masters(p, 'golem') ? GOLEM.masterStumbles : GOLEM.stumbles)) { p.power++; return; }
    finishCombo(p);
    return;
  }
  const nova = p.boost === Boost.Nova;
  p.comboFloors += gained * (nova ? BOOST.novaTimes : 1);
  if (nova && --p.boostLeft <= 0) p.boost = p.boostLeft = 0;
  p.comboJumps++;
  p.comboTicks = comboTicks(p.perks);
}
