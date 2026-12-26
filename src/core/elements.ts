import { CRUMBLE, ELEMENTS_FROM, SHIFT_MOST, STEP_HZ, TOWER, ZONES } from './config';
import { Rng } from './rng';

/** What happens on a platform. Movement is separate, so high in the tower a slippery platform may also move. */
export const Kind = { Plain: 0, Crumble: 1, Spring: 2, Ice: 3, /** There is none: a broken frame hangs in its place. */ Gap: 4 } as const;

export interface Platform {
  /** Edges in the middle position. */
  readonly left: number;
  readonly right: number;
  readonly kind: number;
  /** How far it moves to both sides (0 and 0: it stands), steps of one way there and back, and where it starts. */
  readonly lo: number;
  readonly hi: number;
  readonly period: number;
  readonly phase: number;
  /** What lies on it (`Boost`, 0: nothing) and how far from its left edge. */
  readonly boost: number;
  readonly boostX: number;
  /** What starts here (`Hazard`, 0: nothing). Gust, meteor: the way it goes, -1 or 1. Black hole: its side. Bolt, bug: how many floors higher it strikes. */
  readonly hazard: number;
  readonly aim: number;
  /** How far a bug throws this platform sideways, 0: never. When it does: `shiftNow` in `events.ts`. */
  readonly shift: number;
}

export const still = (left: number, right: number): Platform => ({ left, right, kind: Kind.Plain, lo: 0, hi: 0, period: 1, phase: 0, boost: 0, boostX: 0, hazard: 0, aim: 0, shift: 0 });
export const moves = (p: Platform): boolean => p.hi > p.lo;

/** Distance from the middle position. Slow at both ends, only plain arithmetic, the same on every phone. */
export function offsetAt(p: Platform, tick: number): number {
  if (p.hi === p.lo) return 0;
  const u = (2 * ((tick + p.phase) % p.period)) / p.period, way = u < 1 ? u : 2 - u;
  return p.lo + (p.hi - p.lo) * way * way * (3 - 2 * way);
}

/** Has this platform fallen apart? `crackFloor` and `crackTicks` come from the player who stepped on it. */
export const isGone = (floor: number, crackFloor: number, crackTicks: number): boolean =>
  floor === crackFloor && crackTicks >= CRUMBLE.holdS * STEP_HZ;

/** Shares of floors, 0-1. `series`: chance that a longer row of moving floors starts here. */
interface Recipe { move: number; crumble: number; spring: number; ice: number; series: number; /** Special platforms may also move. */ mixed: boolean }
const r = (move: number, crumble: number, spring: number, ice: number, series = 0, mixed = false): Recipe => ({ move, crumble, spring, ice, series, mixed });

const CENTURY = 100;
/** Beyond time and in infinity every hundred floors has its own layout and its own mixture. They come back in turn. */
export const LAYOUTS = ['free', 'zigzag', 'spiral', 'column', 'pairs'] as const;
const CENTURIES: readonly Recipe[] = [
  r(0.22, 0.16, 0.07, 0.16, 0.05, true), r(0.4, 0.05, 0.07, 0.05, 0.1, true), r(0.1, 0.42, 0.05, 0.06, 0, true),
  r(0.15, 0.08, 0.2, 0.1, 0.03, true), r(0.2, 0.08, 0.05, 0.4, 0.03, true),
];
/** In numbers of `ZONES`: beyond time, the glitch, and infinity. */
export const BEYOND = 7, GLITCH = 8, INFINITY = 9;
/** Beyond time and in infinity every hundred floors has a layout of its own. */
export const isCentury = (floor: number): boolean => floor >= ZONES[INFINITY] || (floor >= ZONES[BEYOND] && floor < ZONES[GLITCH]);
/** The hundreds of such a zone, from 0. */
export const centuryOf = (floor: number): number => Math.floor((floor - (floor >= ZONES[INFINITY] ? ZONES[INFINITY] : ZONES[BEYOND])) / CENTURY);
export const layoutAt = (floor: number): number => (isCentury(floor) ? centuryOf(floor) % LAYOUTS.length : 0);

function recipeAt(floor: number): Recipe {
  if (isCentury(floor)) return CENTURIES[layoutAt(floor)]!;
  if (floor >= ZONES[GLITCH]) return r(0.18, 0.14, 0.08, 0.14, 0.04, true);
  if (floor >= 650) return r(0.2, 0.15, 0.07, 0.16, 0.04, true);
  // Orbit gets its moving rows from its rhythm, all in one beat.
  if (floor >= 450) return r(0, 0.09, 0.05, 0.09);
  if (floor >= 300) return r(0.14, 0.08, 0.04, 0.3);
  if (floor >= 200) return r(0.18, 0.1, 0.13, 0);
  return r(0.32, floor >= 160 ? 0.2 : 0, 0, 0);
}

/** The first platforms with something new are the wide ones after a gate: a quiet place to learn it. */
const LESSONS: Readonly<Record<number, number>> = { 202: Kind.Spring, 205: Kind.Spring, 302: Kind.Ice, 304: Kind.Ice };
const FIRST_MOVES: readonly number[] = [122, 124];
/** A platform that falls apart gives little time, so the next one must be close, tower units between the edges. */
const CLOSE = 0.5;
const GRID = 0.5;

/** Middle of a platform wanted by the layout of this hundred, or -1 when it may be anywhere. */
export function layoutMiddle(floor: number): number {
  const n = floor % CENTURY;
  switch (LAYOUTS[layoutAt(floor)]) {
    case 'zigzag': return n % 2 ? 2.5 : TOWER.width - 2.5;
    case 'spiral': { const way = TOWER.width - 4, at = (n * 1.5) % (2 * way); return 2 + (at < way ? at : 2 * way - at); }
    case 'column': return TOWER.width / 2 + (n % 3 - 1) * 1.5;
    case 'pairs': return n % 4 < 2 ? 2.5 : TOWER.width - 2.5;
    default: return -1;
  }
}

/**
 * Turns some floors of a finished wave into special ones. It has its own random numbers, so the shape of the tower does not
 * depend on it. Neighbours are never further apart than plain ones may be, at any moment of the movement.
 */
export function addElements(seed: number, start: number, floors: Platform[]): void {
  if (start < ELEMENTS_FROM) return;
  const rng = new Rng(seed ^ Math.imul(start + 7, 0x85ebca6b)), count = floors.length;
  const middle = (i: number): number => (floors[i]!.left + floors[i]!.right) / 2;
  let row = 0, before = 0;
  // The run-up before a missing platform and the landing behind it stand still.
  const byGap = (i: number): boolean => floors[i - 1]?.kind === Kind.Gap || floors[i + 1]?.kind === Kind.Gap;
  for (let i = 1; i < count; i++) {
    const floor = start + i, recipe = recipeAt(floor), { left, right } = floors[i]!, hard = floor / (floor + 300);
    // Always the same number of random numbers for a floor.
    const chance = rng.float(), longer = rng.float(), size = rng.int(5), beginning = rng.float(), pace = rng.float();
    if (row > 0) row--;
    else if (longer < recipe.series) row = 4 + size;
    const first = FIRST_MOVES.includes(floor);
    let reach = 0;
    if (first || row > 0 || (chance < recipe.move && !(floor in LESSONS))) {
      const next = i + 1 < count ? Math.abs(middle(i + 1) - middle(i)) : 0;
      reach = Math.min(1.5 + Math.floor(hard * 4) * GRID, SHIFT_MOST - next, SHIFT_MOST - before - Math.abs(middle(i) - middle(i - 1)));
    }
    if (floors[i]!.kind === Kind.Gap || byGap(i)) reach = 0;
    const lo = -Math.min(left, reach), hi = Math.min(TOWER.width - right, reach);
    if (reach > 0 && hi - lo >= 1) {
      const speed = 1.1 + 1.3 * hard + 0.6 * pace, period = Math.floor((2 * (hi - lo) * STEP_HZ) / speed);
      floors[i] = { ...floors[i]!, lo, hi, period, phase: Math.floor(beginning * period) };
      before = Math.max(-lo, hi);
    } else before = Math.max(-floors[i]!.lo, floors[i]!.hi);
  }
  for (let i = 1; i < count; i++) {
    const p = floors[i]!, floor = start + i, recipe = recipeAt(floor), chance = rng.float();
    if (p.kind === Kind.Gap) continue;
    let kind: number = LESSONS[floor] ?? Kind.Plain;
    if (kind === Kind.Plain && (!moves(p) || recipe.mixed)) {
      const { crumble, spring, ice } = recipe;
      if (chance < crumble) kind = Kind.Crumble;
      else if (chance < crumble + spring) kind = Kind.Spring;
      else if (chance < crumble + spring + ice) kind = Kind.Ice;
    }
    if (kind === Kind.Crumble) {
      const next = floors[i + 1];
      // The floor after a wave is as wide as the tower.
      if (moves(p) || byGap(i) || (next && (moves(next) || Math.max(next.left - p.right, p.left - next.right) > CLOSE))) kind = Kind.Plain;
    }
    if (kind !== Kind.Plain) floors[i] = { ...p, kind };
  }
}
