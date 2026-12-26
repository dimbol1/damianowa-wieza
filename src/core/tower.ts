import { DEEP, TOWER, ZONES } from './config';
import { addElements, Kind, layoutMiddle, still, type Platform } from './elements';
import { addEvents } from './events';
import { rhythmOf } from './rhythm';
import { Rng } from './rng';

/** Platforms sit on a half-j. grid, so widths repeat and the view draws each only once. */
export const GRID = 0.5;
const WAVE = {
  /** Floors in one wave of difficulty. Each starts with a full-width floor. */
  length: 25,
  /** A shorter rest before the next zone joins the previous wave. */
  shortest: 10,
} as const;
const WIDTH = {
  narrowest: 2.5,
  widest: 7,
  /** Beyond time the widest ones were cut, not the narrow ones: that is where climbs end. */
  usual: 3.5,
  /** Average width at the bottom, what height takes away, what the end of a wave takes away. */
  start: 6.6,
  height: 3.5,
  wave: 1,
} as const;
/** How far the middle may move from one floor to the next: at the bottom, and added by height. */
const SHIFT = { start: 3, height: 3.5 } as const;
/** Height at which half of the difficulty is reached. */
const HARD_HALF = 180;
/** Wide floors after entering a zone, so there is time to look around. */
const BREATH_FLOORS = 6;

const FULL: Platform = still(0, TOWER.width);

export const floorY = (floor: number): number => floor * TOWER.floorGap;

export function zoneIndex(floor: number): number {
  let zone = 0;
  for (let i = 1; i < ZONES.length; i++) if (floor >= ZONES[i]!) zone = i;
  return zone;
}
export const zoneStart = (floor: number): number => ZONES[zoneIndex(floor)]!;

/** From `DEEP` on more and more platforms are narrower, by whole units: their middles stay, and so do all distances. */
function narrow(start: number, floors: Platform[], breath: number): void {
  for (let i = Math.max(1, breath); i < floors.length; i++) {
    const { left, right, kind } = floors[i]!, cut = Math.floor((start + i - DEEP.from) / DEEP.narrowFloors + ((i * 7) % 10) / 10);
    const less = Math.min(cut, Math.floor(right - left - DEEP.narrowest));
    if (less > 0 && kind === Kind.Plain) floors[i] = still(left + less / 2, right - less / 2);
  }
}

interface Wave { seed: number; start: number; end: number; floors: Platform[] }

/** First floor of the wave and the first floor after it. A zone always starts a new wave. */
function waveAt(floor: number): { start: number; end: number } {
  const zone = zoneIndex(floor), from = ZONES[zone]!, next = ZONES[zone + 1] ?? 0;
  let start = from + Math.floor((floor - from) / WAVE.length) * WAVE.length;
  if (next > 0 && next - start < WAVE.shortest) start -= WAVE.length;
  let end = start + WAVE.length;
  if (next > 0 && next - end < WAVE.shortest) end = next;
  return { start, end };
}

function buildWave(seed: number, start: number, end: number): Wave {
  const rng = new Rng(seed ^ Math.imul(start + 1, 0x9e3779b1));
  const floors: Platform[] = [FULL];
  const toGrid = (v: number): number => Math.floor(v / GRID + 0.5) * GRID;
  const breath = start > 0 && start === zoneStart(start) ? BREATH_FLOORS : 0;
  const rhythm = rhythmOf(start);
  let middle = -1;
  if (rhythm) floors.push(...rhythm(rng, end - start, breath));
  else for (let i = 1; i < end - start; i++) {
    const hard = (start + i) / (start + i + HARD_HALF);
    const average = WIDTH.start - WIDTH.height * hard - (WIDTH.wave * i) / WAVE.length;
    const varied = average + (rng.int(5) - 2) * GRID;
    const width = i < breath ? WIDTH.widest : toGrid(Math.max(WIDTH.narrowest, Math.min(WIDTH.usual, varied)));
    const shift = SHIFT.start + SHIFT.height * hard;
    let min = 0, max = TOWER.width - width;
    if (middle >= 0) {
      min = Math.max(min, toGrid(middle - shift - width / 2));
      max = Math.min(max, toGrid(middle + shift - width / 2));
    }
    const random = min + rng.int((max - min) / GRID + 1) * GRID, planned = layoutMiddle(start + i);
    const left = planned < 0 ? random : Math.max(min, Math.min(max, toGrid(planned - width / 2)));
    floors.push(still(left, left + width));
    middle = left + width / 2;
  }
  if (start >= DEEP.from) narrow(start, floors, breath);
  addElements(seed, start, floors);
  addEvents(seed, start, floors, breath > 0);
  return { seed, start, end, floors };
}

/** Waves are pure functions of the seed. A few recent ones are kept only to save time. */
const recent: Wave[] = [];
const KEPT = 8;
let replaceNext = 0;

export function platformAt(seed: number, floor: number): Platform {
  for (let i = 0; i < recent.length; i++) {
    const w = recent[i]!;
    if (w.seed === seed && floor >= w.start && floor < w.end) return w.floors[floor - w.start]!;
  }
  const { start, end } = waveAt(floor);
  const wave = buildWave(seed, start, end);
  recent[replaceNext] = wave;
  replaceNext = (replaceNext + 1) % KEPT;
  return wave.floors[floor - start]!;
}
