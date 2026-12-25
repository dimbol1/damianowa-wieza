import { HAZARD, TOWER, ZONES } from './config';
import { Kind, still, type Platform } from './elements';
import type { Rng } from './rng';

/**
 * Every zone climbs in its own rhythm, so it can be told with closed eyes. Zones without one here keep the free layout of `tower.ts`.
 * A rhythm gives the floors of one wave after its first, full one. `breath`: so many of them right after a gate are wide, `inside`:
 * floors from the gate to the start of the wave.
 */
type Rhythm = (rng: Rng, count: number, breath: number, inside: number) => Platform[];

const GRID = 0.5, WIDE = 7;
/** A platform with its middle near `middle`, inside the tower and on the grid. */
function around(middle: number, width: number, kind: number = Kind.Plain): Platform {
  const left = Math.max(0, Math.min(TOWER.width - width, Math.floor((middle - width / 2) / GRID + 0.5) * GRID));
  return { ...still(left, left + width), kind };
}
/** From `from` to `to`, in halves. */
const pick = (rng: Rng, from: number, to: number): number => from + rng.int((to - from) / GRID + 1) * GRID;
const rest = (rng: Rng): Platform => around(pick(rng, 3.5, 6.5), WIDE);

/** Street: wide and even, one calm step after another. */
const street: Rhythm = (rng, count, _breath, inside) => {
  const floors: Platform[] = [], width = inside === 0 ? 5 : 4.5;
  let middle = 5, side = rng.int(2) ? 1 : -1;
  for (let i = 1; i < count; i++) {
    if (middle + side * 2 > 7.5 || middle + side * 2 < 2.5) side = -side;
    middle += side * pick(rng, 0.5, 1.5);
    floors.push(around(middle, width));
  }
  return floors;
};

/** Roofs: three close together, then a big step to the other side. Sometimes the middle one of the three is missing. */
const roofs: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let side = rng.int(2) ? 1 : -1, middle = 5, gap = false;
  for (let i = 1; i < count; i++) {
    const missing = rng.float(), width = pick(rng, 3.5, 4), near = pick(rng, -0.5, 0.5), corner = pick(rng, 2.25, 2.75);
    if (i < breath) { floors.push(rest(rng)); continue; }
    const step = (i - first) % 3;
    if (step === 0) {
      side = -side;
      middle = 5 + side * corner;
      gap = i + 2 < count && (missing < HAZARD.gapShare || (breath > 0 && i === first));
      floors.push(around(middle, gap ? HAZARD.gapBefore : width));
    } else floors.push(around(middle + near, gap && step === 2 ? HAZARD.gapBefore - 1 : width, gap && step === 1 ? Kind.Gap : Kind.Plain));
  }
  return floors;
};

/** Above the clouds: narrow, left and right in turn. The first gust still finds wide ones. */
const clouds: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [];
  let side = rng.int(2) ? 1 : -1;
  for (let i = 1; i < count; i++) {
    const narrow = pick(rng, 3, 4), width = i < 2 * breath ? 5 : narrow, off = pick(rng, 1, 2.5);
    side = -side;
    floors.push(i < breath ? rest(rng) : around(5 + side * off, width));
  }
  return floors;
};

/** Storm: three narrow ones, then a wide one to breathe. */
const storm: Rhythm = (rng, count, breath) => {
  const floors: Platform[] = [], first = Math.max(1, breath);
  let middle = 5;
  for (let i = 1; i < count; i++) {
    const width = pick(rng, 2.5, 3), way = pick(rng, 1.5, 3.5) * (rng.int(2) ? 1 : -1);
    if (i < breath) { floors.push(rest(rng)); continue; }
    if ((i - first) % 4 === 3) { middle = 5; floors.push(around(middle, 5)); continue; }
    middle += middle + way > 8.5 || middle + way < 1.5 ? -way : way;
    floors.push(around(middle, width));
  }
  return floors;
};

const RHYTHMS: readonly Rhythm[] = [street, roofs, clouds, storm];
export function rhythmOf(floor: number): Rhythm | null {
  for (let i = 0; i < RHYTHMS.length; i++) if (floor < ZONES[i + 1]!) return RHYTHMS[i]!;
  return null;
}
