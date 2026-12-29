import { BODY, BOOST, HAZARD, MOVE, SHIFT_MOST, STEP_HZ, TOWER, ZONES } from './config';
import { BEYOND, centuryOf, GLITCH, Kind, moves, offsetAt, type Platform } from './elements';
import { Rng } from './rng';
import type { PlayerState } from './simulation';
import { floorY, platformAt, zoneStart } from './tower';

/** Things that lie on platforms and help whoever touches them. */
export const Boost = { None: 0, Espresso: 1, Chimney: 2, Feather: 3, Charge: 4, Glow: 5, Magnet: 6, Dust: 7, Undo: 8, Nova: 9 } as const;
/** Things that disturb. A missing platform is a hazard too, but it is a `Kind`: it does not happen in time. Frost waits on its own platform. */
export const Hazard = { None: 0, Gust: 1, Bolt: 2, Frost: 3, Meteor: 4, Hole: 5, Bug: 6, Eclipse: 7 } as const;

const ticks = (seconds: number): number => Math.floor(seconds * STEP_HZ + 0.5);
export const GUST_WARN = ticks(HAZARD.gustWarnS), GUST_END = GUST_WARN + ticks(HAZARD.gustS);
export const BOLT_WARN = ticks(HAZARD.boltWarnS), BOLT_END = BOLT_WARN + ticks(HAZARD.boltS);
export const FROST = ticks(HAZARD.frostS);
export const METEOR_WARN = ticks(HAZARD.meteorWarnS), METEOR_END = METEOR_WARN + ticks(HAZARD.meteorS);
export const HOLE_WARN = ticks(HAZARD.holeWarnS), HOLE_END = HOLE_WARN + ticks(HAZARD.holeS);
export const BUG_WARN = ticks(HAZARD.bugWarnS), ECLIPSE_END = ticks(HAZARD.eclipseS);
/** In the order of `Hazard`: steps from the start to the end, 0 when time does not end it. */
const ENDS: readonly number[] = [0, GUST_END, BOLT_END, 0, METEOR_END, HOLE_END, 0, ECLIPSE_END];
/** Floors from one to the next, at least, and up to so many more. */
const EVERY: readonly (readonly [number, number])[] = [[1, 0], [HAZARD.gustEvery, HAZARD.gustMore], [HAZARD.boltEvery, HAZARD.boltMore],
  [HAZARD.frostEvery, HAZARD.frostMore], [HAZARD.meteorEvery, HAZARD.meteorMore], [HAZARD.holeEvery, HAZARD.holeMore],
  [HAZARD.bugEvery, HAZARD.bugMore], [HAZARD.eclipseEvery, HAZARD.eclipseMore]];
/** The way up of the warm air, for the picture only. */
const CHIMNEY_TICKS = ticks(0.7);

/** Is it measured in uses and not in time? */
export const isCounted = (boost: number): boolean => boost === Boost.Charge || boost === Boost.Dust || boost === Boost.Nova;
/** Steps the boost lasts, or its uses. */
export function boostTicks(boost: number): number {
  if (boost === Boost.Espresso) return ticks(BOOST.espressoS);
  if (boost === Boost.Feather) return ticks(BOOST.featherS);
  if (boost === Boost.Glow) return ticks(BOOST.glowS);
  if (boost === Boost.Magnet) return ticks(BOOST.magnetS);
  if (boost === Boost.Dust || boost === Boost.Undo) return 1;
  if (boost === Boost.Nova) return BOOST.novaJumps;
  return boost === Boost.Charge ? BOOST.chargeJumps : CHIMNEY_TICKS;
}

/** What each zone has, in the order of ZONES. The street has its boost only in its second half. */
export const ZONE_BOOST: readonly number[] = [Boost.Espresso, Boost.Chimney, Boost.Feather, Boost.Charge, Boost.Glow, Boost.Magnet, Boost.Dust, Boost.None, Boost.Undo, Boost.Nova];
export const ZONE_HAZARD: readonly number[] = [Hazard.None, Hazard.None, Hazard.Gust, Hazard.Bolt, Hazard.Frost, Hazard.Meteor, Hazard.Hole, Hazard.None, Hazard.Bug, Hazard.Eclipse];
export const BOOSTS_FROM = 25;
/** Beyond time every hundred floors borrows from another zone. Each time all layouts are through, the list moves on by one. The frost comes first: it is the mildest. */
export const BORROWED = [4, 2, 3, 5, 6] as const;
/** The zone whose boost and hazard are met on this floor. */
export function eventZone(floor: number): number {
  let zone = 0;
  while (floor >= (ZONES[zone + 1] ?? Infinity)) zone++;
  if (zone !== BEYOND) return zone;
  const n = centuryOf(floor);
  return BORROWED[(n + Math.floor(n / BORROWED.length)) % BORROWED.length]!;
}

/** The boost of the wave that starts here. */
export function boostOf(start: number): number {
  const zone = eventZone(start), wave = Math.floor((start - ZONES[GLITCH]) / 25);
  return ZONE_BOOST[zone === GLITCH && wave % BOOST.undoWaves !== 0 ? BORROWED[wave % BORROWED.length]! : zone]!;
}

/** Where a bug may throw platform `k`: as far as the walls and both neighbours allow, first the way `way`. 0: nowhere. */
function bugShift(floors: readonly Platform[], k: number, way: number): number {
  const p = floors[k]!, before = floors[k - 1]!, after = floors[k + 1];
  if (!after || moves(p) || p.boost !== 0 || p.kind === Kind.Crumble || p.kind === Kind.Gap) return 0;
  const middle = (p.left + p.right) / 2, near = (n: Platform, x: number): boolean => Math.abs((n.left + n.right) / 2 - x) <= Math.min(HAZARD.bugReach, SHIFT_MOST - Math.max(-n.lo, n.hi));
  for (const side of [way, -way]) for (let d: number = HAZARD.bugMost; d >= HAZARD.bugLeast; d -= 0.5)
    if (p.left + side * d >= 0 && p.right + side * d <= TOWER.width && near(before, middle + side * d) && near(after, middle + side * d)) return side * d;
  return 0;
}

/** Puts one boost and the hazards into a finished wave. Own random numbers again, so nothing else depends on them. `gate`: the first wave of a zone. */
export function addEvents(seed: number, start: number, floors: Platform[], gate: boolean): void {
  const zone = eventZone(start), boost = boostOf(start), hazard = ZONE_HAZARD[zone]!, count = floors.length;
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
  const [every, more] = EVERY[hazard]!;
  // The first one right after the quiet floors, where platforms are still wide.
  for (let i = gate ? quiet + 1 : quiet + rng.int(more), n = 0; i < count - 3; i += every + rng.int(more + 1), n++) {
    const far = 2 + rng.int(2), way = rng.int(2) ? 1 : -1;
    let aim: number = way;
    if (hazard === Hazard.Bolt) {
      // Never a platform that may be gone. The first one strikes where there is much room.
      const fits = (k: number): boolean => floors[i + k]!.kind !== Kind.Crumble;
      if (gate && n === 0) { aim = 2; if (!fits(2)) floors[i + 2] = { ...floors[i + 2]!, kind: Kind.Plain }; } else aim = fits(far) ? far : 5 - far;
      if (!fits(aim)) continue;
    }
    // Frost needs a platform to lie on, and its sign needs room: no boost above and no number of the floor below.
    const clear = (k: number): boolean => k < count && floors[k]!.kind === Kind.Plain && floors[k]!.boost === 0 && (start + k) % 10 !== 0;
    if (hazard === Hazard.Frost && gate && n === 0) { const k = floors[i]!.boost ? i + 1 : i; floors[k] = { ...floors[k]!, kind: Kind.Plain }; }
    if (hazard === Hazard.Bug) {
      // Landing on a floor starts it two or three floors below. Not every platform has room to jump.
      let put = false;
      for (let on = i; on < Math.min(i + (gate && n === 0 ? 8 : 3), count - 4) && !put; on++) for (const k of [far, 5 - far]) {
        const shift = bugShift(floors, on + k, way);
        if (put || shift === 0) continue;
        floors[on + k] = { ...floors[on + k]!, shift };
        floors[on] = { ...floors[on]!, hazard, aim: k };
        put = true;
      }
      continue;
    }
    const at = hazard !== Hazard.Frost || clear(i) ? i : clear(i + 1) ? i + 1 : clear(i + 2) ? i + 2 : -1;
    if (at < 0) continue;
    floors[at] = { ...floors[at]!, hazard, aim };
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

/** Somebody has landed. `below`: the highest floor before. Does a hazard of one of the new floors start? Only one at a time. */
export function hazardStarts(p: PlayerState, seed: number, below: number, floor: number): void {
  if (p.hazardFloor >= 0) {
    // Behind a gate it is quiet at once.
    if (zoneStart(floor) > p.hazardFloor) { quiet(p); return; }
    // Frost melts when somebody lands elsewhere, and leaves room for the next one.
    if (floor === p.hazardFloor || hazardNow(p, seed) !== Hazard.Frost) return;
    quiet(p);
  }
  for (let f = floor; f > below || f === floor; f--) {
    const { hazard } = platformAt(seed, f);
    // Frost works on whoever stands there, also after coming back. The others start once, and also when their floor was jumped over.
    if (hazard === 0 || (hazard === Hazard.Frost ? f !== floor : f <= below)) continue;
    p.hazardFloor = f;
    p.hazardTicks = 0;
    return;
  }
}
function quiet(p: PlayerState): void { p.hazardFloor = -1; p.hazardTicks = 0; }
/** The hazard at work (`Hazard`, 0: none). */
export const hazardNow = (p: PlayerState, seed: number): number => (p.hazardFloor < 0 ? 0 : platformAt(seed, p.hazardFloor).hazard);

/** The way the wind pushes now: -1, 1, or 0 when there is none. */
export function gustAt(p: PlayerState, seed: number): number {
  if (p.hazardFloor < 0 || p.hazardTicks < GUST_WARN) return 0;
  const { hazard, aim } = platformAt(seed, p.hazardFloor);
  return hazard === Hazard.Gust ? aim : 0;
}

/** Is the platform under the feet slippery because of the frost? */
export const isFrozen = (p: PlayerState, seed: number, floor: number): boolean =>
  floor === p.hazardFloor && p.hazardTicks >= FROST && hazardNow(p, seed) === Hazard.Frost;

/** Where the meteor of this floor is, `k` from 0 (outside one wall) to 1 (outside the other). `aim`: the way it flies. */
export const meteorX = (aim: number, k: number): number => TOWER.width / 2 + aim * (2 * k - 1) * (TOWER.width / 2 + 1);
export const meteorY = (floor: number, k: number): number => floorY(floor) + TOWER.floorGap * (HAZARD.meteorFrom + (HAZARD.meteorTo - HAZARD.meteorFrom) * k);
export const holeX = (aim: number): number => TOWER.width / 2 + aim * HAZARD.holeOff;
export const holeY = (floor: number): number => floorY(floor + HAZARD.holeUp);

function meteorHits(p: PlayerState, seed: number): boolean {
  if (p.hazardTicks < METEOR_WARN || p.floor >= 0 || p.vy <= 0) return false;
  const k = (p.hazardTicks - METEOR_WARN) / (METEOR_END - METEOR_WARN), x = meteorX(platformAt(seed, p.hazardFloor).aim, k), y = meteorY(p.hazardFloor, k);
  const dx = Math.max(0, Math.abs(x - p.x) - BODY.half), dy = Math.max(0, p.y - y, y - p.y - BODY.height);
  return dx * dx + dy * dy < HAZARD.meteorHalf * HAZARD.meteorHalf;
}

/** Change of the sideways speed in the air that the hazard wants now, j./s²: wind, or the pull of a black hole. */
export function pushAt(p: PlayerState, seed: number): number {
  if (p.floor >= 0 || p.hazardFloor < 0) return 0;
  if (hazardNow(p, seed) !== Hazard.Hole) return gustAt(p, seed) * HAZARD.gustPush;
  if (p.hazardTicks < HOLE_WARN || Math.abs(p.y - holeY(p.hazardFloor)) > HAZARD.holeReach) return 0;
  // Close to its middle it lets go, so nobody trembles there.
  return Math.max(-1, Math.min(1, holeX(platformAt(seed, p.hazardFloor).aim) - p.x)) * HAZARD.holePull;
}

/** The platform the lightning is going to strike, or -1. */
export function boltFloor(p: PlayerState, seed: number): number {
  if (p.hazardFloor < 0) return -1;
  const { hazard, aim } = platformAt(seed, p.hazardFloor);
  return hazard === Hazard.Bolt ? p.hazardFloor + aim : -1;
}

/** The platform that a bug marks or has thrown aside, or -1. */
export function bugFloor(p: PlayerState, seed: number): number {
  if (p.hazardFloor < 0) return -1;
  const { hazard, aim } = platformAt(seed, p.hazardFloor);
  return hazard === Hazard.Bug ? p.hazardFloor + aim : -1;
}
/** How far this platform is from its usual place now, or `later` steps from now: only a bug does that, and it stays so until it is out of the view. */
export const shiftNow = (p: PlayerState, seed: number, floor: number, plat: Platform, later = 0): number =>
  plat.shift !== 0 && p.hazardTicks + later >= BUG_WARN && bugFloor(p, seed) === floor ? plat.shift : 0;

/** Once per step, after the player has moved. */
export function hazardStep(p: PlayerState, seed: number): void {
  const hazard = hazardNow(p, seed);
  if (hazard === 0) return;
  if (hazard === Hazard.Frost) { if (p.floor === p.hazardFloor && p.hazardTicks < FROST) p.hazardTicks++; return; }
  if (hazard === Hazard.Bug) {
    // Once it has jumped it stays there. Nobody ever sees it come back.
    if (p.hazardTicks < BUG_WARN) p.hazardTicks++;
    else if (floorY(bugFloor(p, seed)) < p.cameraY - TOWER.floorGap) quiet(p);
    return;
  }
  p.hazardTicks++;
  let over = p.hazardTicks >= ENDS[hazard]!;
  // The meteor takes the way up and nothing else.
  if (hazard === Hazard.Meteor && meteorHits(p, seed)) { p.vy = 0; over = true; }
  const target = boltFloor(p, seed);
  if (target >= 0 && p.hazardTicks >= BOLT_WARN && p.floor === target) {
    // It takes a part of the bar and never the combo itself.
    if (p.comboTicks > 1) p.comboTicks = Math.floor(p.comboTicks * HAZARD.boltKeeps);
    over = true;
  }
  if (over) quiet(p);
}
