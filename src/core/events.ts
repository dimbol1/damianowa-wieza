import { BODY, BOOST, HAZARD, MOVE, STEP_HZ, TOWER, ZONES } from './config';
import { Kind, moves, offsetAt, type Platform } from './elements';
import { Rng } from './rng';
import type { PlayerState } from './simulation';
import { floorY, platformAt, zoneStart } from './tower';

/** Things that lie on platforms and help whoever touches them. */
export const Boost = { None: 0, Espresso: 1, Chimney: 2, Feather: 3, Charge: 4 } as const;
/** Things that disturb. A missing platform is a hazard too, but it is a `Kind`: it does not happen in time. */
export const Hazard = { None: 0, Gust: 1, Bolt: 2 } as const;

const ticks = (seconds: number): number => Math.floor(seconds * STEP_HZ + 0.5);
export const GUST_WARN = ticks(HAZARD.gustWarnS), GUST_END = GUST_WARN + ticks(HAZARD.gustS);
export const BOLT_WARN = ticks(HAZARD.boltWarnS), BOLT_END = BOLT_WARN + ticks(HAZARD.boltS);
/** The way up of the warm air, for the picture only. */
const CHIMNEY_TICKS = ticks(0.7);

/** Steps the boost lasts, for the charge its jumps. */
export function boostTicks(boost: number): number {
  if (boost === Boost.Espresso) return ticks(BOOST.espressoS);
  if (boost === Boost.Feather) return ticks(BOOST.featherS);
  return boost === Boost.Charge ? BOOST.chargeJumps : CHIMNEY_TICKS;
}

/** What each zone has, in the order of ZONES. The street has its boost only in its second half. */
const ZONE_BOOST: readonly number[] = [Boost.Espresso, Boost.Chimney, Boost.Feather, Boost.Charge];
const ZONE_HAZARD: readonly number[] = [Hazard.None, Hazard.None, Hazard.Gust, Hazard.Bolt];
const BOOSTS_FROM = 25;

/** Puts one boost and the hazards into a finished wave. Own random numbers again, so nothing else depends on them. `gate`: the first wave of a zone. */
export function addEvents(seed: number, start: number, floors: Platform[], gate: boolean): void {
  let zone = 0;
  while (zone + 1 < ZONES.length && start >= ZONES[zone + 1]!) zone++;
  const boost = ZONE_BOOST[zone] ?? 0, hazard = ZONE_HAZARD[zone] ?? 0, count = floors.length;
  if (!boost && !hazard) return;
  const rng = new Rng(seed ^ Math.imul(start + 13, 0xc2b2ae35)), quiet = gate ? HAZARD.quietFloors : 2;
  if (start >= BOOSTS_FROM) {
    const from = quiet, room = count - 5 - from, first = rng.int(room), spot = rng.float();
    // Best on a platform that stands still. The warm air must not end where a platform is missing.
    for (const easy of [true, false]) {
      let put = false;
      for (let n = 0; n < room && !put; n++) {
        const i = from + ((first + n) % room), p = floors[i]!, width = p.right - p.left;
        if (p.kind !== Kind.Plain || (easy && moves(p)) || floors[i + BOOST.chimneyFloors]!.kind === Kind.Gap) continue;
        floors[i] = { ...p, boost, boostX: 0.75 + Math.floor(spot * ((width - 1.5) * 4 + 1)) / 4 };
        put = true;
      }
      if (put) break;
    }
  }
  if (!hazard) return;
  const gust = hazard === Hazard.Gust, every = gust ? HAZARD.gustEvery : HAZARD.boltEvery, more = gust ? HAZARD.gustMore : HAZARD.boltMore;
  // The first one right after the quiet floors, where platforms are still wide.
  for (let i = gate ? quiet + 1 : quiet + rng.int(more), n = 0; i < count - 3; i += every + rng.int(more + 1), n++) {
    const far = 2 + rng.int(2), way = rng.int(2) ? 1 : -1;
    let aim: number = way;
    if (!gust) {
      // Never a platform that may be gone. The first one strikes where there is much room.
      const fits = (k: number): boolean => floors[i + k]!.kind !== Kind.Crumble;
      if (gate && n === 0) { aim = 2; if (!fits(2)) floors[i + 2] = { ...floors[i + 2]!, kind: Kind.Plain }; } else aim = fits(far) ? far : 5 - far;
      if (!fits(aim)) continue;
    }
    floors[i] = { ...floors[i]!, hazard, aim };
  }
}

/** The quickest fall of this player now. */
export const fallMost = (p: PlayerState): number => (p.boost === Boost.Feather ? BOOST.featherFall : MOVE.maxFall);

/** The floor of a boost that the body touches now, or -1. */
export function boostReached(p: PlayerState, seed: number, tick: number): number {
  const low = Math.max(0, Math.floor(p.y / TOWER.floorGap));
  for (let f = low; f <= low + 1; f++) {
    if (f <= p.boostFloor) continue;
    const plat = platformAt(seed, f), y = floorY(f);
    if (plat.boost === 0 || p.y >= y + BOOST.height || p.y + BODY.height <= y) continue;
    if (Math.abs(p.x - plat.left - offsetAt(plat, tick) - plat.boostX) < BODY.half + BOOST.half) return f;
  }
  return -1;
}

/** Somebody has landed higher than ever: does a hazard of one of the floors on the way start? Only one at a time. */
export function hazardStarts(p: PlayerState, seed: number, below: number, floor: number): void {
  if (p.hazardFloor >= 0) {
    // Behind a gate it is quiet at once.
    if (zoneStart(floor) > p.hazardFloor) { p.hazardFloor = -1; p.hazardTicks = 0; }
    return;
  }
  for (let f = floor; f > below; f--) if (platformAt(seed, f).hazard !== 0) { p.hazardFloor = f; p.hazardTicks = 0; return; }
}

/** The way the wind pushes now: -1, 1, or 0 when there is none. */
export function gustAt(p: PlayerState, seed: number): number {
  if (p.hazardFloor < 0 || p.hazardTicks < GUST_WARN) return 0;
  const { hazard, aim } = platformAt(seed, p.hazardFloor);
  return hazard === Hazard.Gust ? aim : 0;
}

/** The platform the lightning is going to strike, or -1. */
export function boltFloor(p: PlayerState, seed: number): number {
  if (p.hazardFloor < 0) return -1;
  const { hazard, aim } = platformAt(seed, p.hazardFloor);
  return hazard === Hazard.Bolt ? p.hazardFloor + aim : -1;
}

/** Once per step, after the player has moved. */
export function hazardStep(p: PlayerState, seed: number): void {
  if (p.hazardFloor < 0) return;
  p.hazardTicks++;
  const target = boltFloor(p, seed);
  let over = p.hazardTicks >= (target < 0 ? GUST_END : BOLT_END);
  if (target >= 0 && p.hazardTicks >= BOLT_WARN && p.floor === target) {
    // It takes a part of the bar and never the combo itself.
    if (p.comboTicks > 1) p.comboTicks = Math.floor(p.comboTicks * HAZARD.boltKeeps);
    over = true;
  }
  if (over) { p.hazardFloor = -1; p.hazardTicks = 0; }
}
