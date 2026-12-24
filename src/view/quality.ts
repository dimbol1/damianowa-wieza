export type Level = 'low' | 'medium' | 'high';
export type QualityChoice = Level | 'auto';
export const LEVELS: readonly Level[] = ['low', 'medium', 'high'];

/** Only the picture depends on the level, never the game. */
export interface Quality {
  /** Picture pixels per screen point, at most. */
  readonly dpr: number;
  readonly layers: number;
  /** Share of the particle pools in use. */
  readonly particles: number;
}
export const QUALITY: Readonly<Record<Level, Quality>> = {
  low: { dpr: 1.1, layers: 2, particles: 0.35 },
  medium: { dpr: 1.5, layers: 3, particles: 0.5 },
  high: { dpr: 2, layers: 4, particles: 1 },
};

/** Frames needed for a verdict. */
const WINDOW = 900;
/** A frame this many times longer than usual is late. */
const LATE = 1.5;
/** More late frames than this mean that the phone cannot keep up. */
const BAD_SHARE = 0.04;
/** Slower than this all the time also means trouble, or a phone limited to 30 FPS to save power. */
const SLOW_MS = 21;

/**
 * Chooses the level from measured frames. It only ever goes down, one level per run, and goes back up when that did not help:
 * a phone in power saving mode shows 30 frames whatever we draw.
 */
export class QualityTuner {
  level: Level;
  private readonly times = new Float64Array(WINDOW);
  private count = 0;
  /** Badness before the last step down, or -1. */
  private before = -1;
  private settled = false;

  constructor(start: Level) { this.level = start; }

  /** A frame of a running game. */
  add(ms: number): void {
    if (ms <= 0 || ms > 250) return;
    this.times[this.count % WINDOW] = ms;
    this.count++;
  }

  /** Called between runs. True when the level has changed. */
  decide(): boolean {
    if (this.settled || this.count < WINDOW) return false;
    const sorted = this.times.slice().sort(), usual = sorted[WINDOW >> 1]!;
    const late = sorted.reduce((n, t) => n + (t > usual * LATE ? 1 : 0), 0) / WINDOW;
    const bad = late + (usual > SLOW_MS ? 1 : 0);
    this.count = 0;
    const at = LEVELS.indexOf(this.level);
    if (this.before >= 0 && bad > this.before * 0.7) {
      this.level = LEVELS[at + 1]!;
      this.settled = true;
      return true;
    }
    this.before = -1;
    if (bad <= BAD_SHARE || at === 0) return false;
    this.before = bad;
    this.level = LEVELS[at - 1]!;
    return true;
  }
}

/** A first guess, before anything is measured. */
export function firstLevel(cores: number, memoryGb: number | undefined): Level {
  if (memoryGb !== undefined && memoryGb <= 2) return 'low';
  if (cores <= 4 && memoryGb !== undefined && memoryGb <= 4) return 'medium';
  return 'high';
}
