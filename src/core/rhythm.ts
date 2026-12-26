import { HAZARD, STEP_HZ, TOWER, ZONES } from './config';
import { Kind, still, type Platform } from './elements';
import type { Rng } from './rng';

/**
 * Every zone climbs in its own rhythm, so it can be told with closed eyes. Zones without one here keep the free layout of `tower.ts`.
 * A rhythm gives the floors of one wave after its first, full one. `breath`: so many of them right after a gate are wide.
 */
type Rhythm = (rng: Rng, count: number, breath: number) => Platform[];

const GRID = 0.5, WIDE = 7;
/** Everything is measured from the walls or from the middle, so a wider tower is used from wall to wall. */
const MIDDLE = TOWER.width / 2;
/** So far from the left wall, or from the right one. */
const beside = (side: number, away: number): number => (side < 0 ? away : TOWER.width - away);
/** A platform with its middle near `middle`, inside the tower and on the grid. */
function around(middle: number, width: number, kind: number = Kind.Plain): Platform {
  const left = Math.max(0, Math.min(TOWER.width - width, Math.floor((middle - width / 2) / GRID + 0.5) * GRID));
  return { ...still(left, left + width), kind };
}
/** The last platform before a big step to the other side is never too close to its wall, or the step would be longer than `SHIFT_MOST`. */
const inner = (middle: number): number => Math.max(2.5, Math.min(TOWER.width - 2.5, middle));
/** From `from` to `to`, in halves. */
const pick = (rng: Rng, from: number, to: number): number => from + rng.int((to - from) / GRID + 1) * GRID;
const rest = (rng: Rng): Platform => around(pick(rng, WIDE / 2, TOWER.width - WIDE / 2), WIDE);

/** Street: wide and even, one calm step after another. */
const street: Rhythm = (rng, count) => {
  const floors: Platform[] = [], width = 5.5;
  let middle = MIDDLE, side = rng.int(2) ? 1 : -1;
  for (let i = 1; i < count; i++) {
    if (middle + side * 2 > TOWER.width - 2.5 || middle + side * 2 < 2.5) side = -side;
    middle += side * pick(rng, 0.5, 2);
    floors.push(around(middle, width));
  }
  return floors;
};

/** Roofs: three close together, then a big step to the other side. Sometimes the middle one of the three is missing. */
const roofs: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let side = rng.int(2) ? 1 : -1, middle = MIDDLE, gap = false;
  for (let i = 1; i < count; i++) {
    const missing = rng.float(), width = pick(rng, 4, 4.5), near = pick(rng, -0.5, 0.5), corner = pick(rng, 2.25, 2.75);
    if (i < breath) { floors.push(rest(rng)); continue; }
    const step = (i - first) % 3;
    if (step === 0) {
      side = -side;
      middle = beside(side, corner);
      gap = i + 2 < count && (missing < HAZARD.gapShare || (breath > 0 && i === first));
      floors.push(around(middle, gap ? HAZARD.gapBefore : width));
    } else floors.push(around(inner(middle + near), gap && step === 2 ? HAZARD.gapBefore - 1 : width, gap && step === 1 ? Kind.Gap : Kind.Plain));
  }
  return floors;
};

/** Above the clouds: narrow, left and right in turn. The first gust still finds wide ones. */
const clouds: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [];
  let side = rng.int(2) ? 1 : -1;
  for (let i = 1; i < count; i++) {
    const narrow = pick(rng, 3, 4.5), width = i < 2 * breath ? 5 : narrow, away = pick(rng, 2.5, 4);
    side = -side;
    floors.push(i < breath ? rest(rng) : around(beside(side, away), width));
  }
  return floors;
};

/** Storm: three narrow ones, then a wide one to breathe. */
const storm: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let middle = MIDDLE;
  for (let i = 1; i < count; i++) {
    const width = pick(rng, 2.5, 3.5), way = pick(rng, 1.5, 3.5) * (rng.int(2) ? 1 : -1);
    if (i < breath) { floors.push(rest(rng)); continue; }
    if ((i - first) % 4 === 3) { middle = MIDDLE; floors.push(around(middle, 5)); continue; }
    middle += middle + way > TOWER.width - 1.5 || middle + way < 1.5 ? -way : way;
    floors.push(around(middle, width));
  }
  return floors;
};

/** Aurora: one gentle wave from wall to wall and back. */
const aurora: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [];
  let side = rng.int(2) ? 1 : -1, middle = MIDDLE;
  for (let i = 1; i < count; i++) {
    const width = 3.5 + (rng.int(3) ? 0 : GRID), step = pick(rng, 1, 2);
    if (i < breath) { floors.push(rest(rng)); continue; }
    if (middle + side * step > TOWER.width - 1.75 || middle + side * step < 1.75) side = -side;
    middle += side * step;
    // The first frost is met where there is room.
    floors.push(around(middle, i < 2 * breath ? 5 : width));
  }
  return floors;
};

/** Orbit: a column of four, then a row of five that moves. All rows of the zone share one beat. */
const ORBIT_BEAT = 4 * STEP_HZ, COLUMN = 4, ROW = 5, SWING = MIDDLE - 3;
const orbit: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let side = rng.int(2) ? 1 : -1, middle = MIDDLE;
  for (let i = 1; i < count; i++) {
    const width = rng.int(5) < 2 ? 2.5 : 3, near = pick(rng, -0.5, 0.5), corner = pick(rng, 3, 4);
    if (i < breath) { floors.push(rest(rng)); continue; }
    const step = (i - first) % (COLUMN + ROW);
    if (step === 0) { side = -side; middle = beside(side, corner); }
    if (step < COLUMN) floors.push(around(middle + near, i < 2 * breath ? 4 : width));
    else floors.push({ ...around(MIDDLE + near, width), lo: -SWING, hi: SWING, period: ORBIT_BEAT });
  }
  return floors;
};

/** Nebula: pairs, left and right in turn. Sometimes the floor between two pairs is missing. */
const nebula: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let side = rng.int(2) ? 1 : -1, middle = MIDDLE, step = 0, gap = false;
  for (let i = 1; i < count; i++) {
    const missing = rng.float(), width = pick(rng, 2.5, 3), near = pick(rng, -0.5, 0.5), corner = pick(rng, 2.5, 3);
    if (i < breath) { floors.push(rest(rng)); continue; }
    if (step === 2) { step = 0; floors.push(around(middle, 4, Kind.Gap)); continue; }
    if (step === 0) {
      side = -side;
      middle = beside(side, corner);
      gap = i > first && i + 3 < count && missing < HAZARD.pairGapShare;
      floors.push(around(middle, i < 2 * breath ? 5 : width));
      step = 1;
    } else {
      floors.push(around(inner(middle + near), gap ? HAZARD.gapBefore : i < 2 * breath ? 5 : width));
      step = gap ? 2 : 0;
    }
  }
  return floors;
};

/** Glitch: copy and paste. Four platforms come three times in the same way, then four others from the other side. */
const COPIED = 4, COPIES = 3;
const glitch: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let side = rng.int(2) ? 1 : -1, row: Platform[] = [];
  for (let i = 1; i < count; i++) {
    const corner = pick(rng, 2.5, 3.5), a = pick(rng, 2.5, 3.5), b = pick(rng, 0.5, 1.5), back = pick(rng, 1, 2), width = pick(rng, 2.5, 3);
    if (i < breath) { floors.push(rest(rng)); continue; }
    const step = (i - first) % (COPIED * COPIES);
    if (step === 0) {
      side = -side;
      row = [0, a, a + b, back].map((away) => around(beside(side, corner + away), width));
    }
    floors.push(row[step % COPIED]!);
  }
  return floors;
};

/** In the order of `ZONES`. The hundreds beyond time and in infinity have their layouts in `elements.ts`. */
const RHYTHMS: readonly (Rhythm | null)[] = [street, roofs, clouds, storm, aurora, orbit, nebula, null, glitch, null];
export function rhythmOf(floor: number): Rhythm | null {
  let zone = 0;
  while (floor >= (ZONES[zone + 1] ?? Infinity)) zone++;
  return RHYTHMS[zone]!;
}
