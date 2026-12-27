import { STEP_HZ } from '../core/config';
import type { Phase } from './session';

/** Least time between two pictures, ms. 0: as often as the screen shows them. */
const HALF = 1000 / 30, FULL = 1000 / 60;
/** Nothing moves in a pause, so it is hardly ever drawn. */
const STILL = 500;
/** Browsers report times unevenly, and a 90 Hz screen must not fall to 45. Only until the screen is known. */
const SLACK = 6;
/** Refreshes from which the rate of the screen is told, and how many are enough for a first guess. */
const SEEN = 64, ENOUGH = 10;
/** Longer than this the page was away. */
const AWAY_MS = 100;
/** Share of one more refresh that is still waited for: 90 Hz stays 90 and does not become 45. */
const ROUND_UP = 0.35;
/** How quickly the even clock follows the real one. */
const FOLLOW = 0.15;

/**
 * Tells how often the screen shows a picture, from uneven times and with some refreshes missing. Phones change it on their own:
 * 120, 80 and 60 times a second.
 */
export class Refresh {
  private readonly times = new Float64Array(SEEN);
  private readonly sorted = new Float64Array(SEEN);
  private count = 0;
  private last = -1;
  /** When the last refresh should have been: an even clock beside the uneven one of the browser. */
  private beat = 0;
  /** Time between two refreshes, ms. 0: not known yet. */
  ms = 0;

  /** Every refresh, also one that is not drawn. Returns how many have passed since the one before: more than 1 when some were lost. */
  add(now: number): number {
    const gone = now - this.last, first = this.last < 0;
    this.last = now;
    if (first || gone <= 0 || gone > AWAY_MS) { this.beat = now; return 1; }
    this.times[this.count++ % SEEN] = gone;
    if (this.count >= ENOUGH && (this.count < SEEN || this.count % 8 === 0)) this.measure();
    if (!this.ms) { this.beat = now; return 1; }
    const passed = Math.max(1, Math.round((now - this.beat) / this.ms));
    this.beat += passed * this.ms;
    this.beat += (now - this.beat) * FOLLOW;
    return passed;
  }
  private measure(): void {
    const n = Math.min(SEEN, this.count), sorted = this.sorted.fill(Infinity);
    for (let i = 0; i < n; i++) sorted[i] = this.times[i]!;
    sorted.sort();
    // A usual one tells how many refreshes went by in each of the others. All of them together are exact, however uneven each one is.
    const middle = sorted[Math.floor(n * 0.4)]!, usual = Math.abs(middle - this.ms) < this.ms * 0.15 ? this.ms : middle;
    let sum = 0, many = 0;
    for (let i = 0; i < n; i++) { sum += sorted[i]!; many += Math.max(1, Math.round(sorted[i]! / usual)); }
    // Small changes are only unevenness, a big one is another rate.
    const now = sum / many;
    this.ms = this.ms && Math.abs(now - this.ms) < this.ms * 0.15 ? this.ms + (now - this.ms) * 0.25 : now;
  }
}
/** The fall itself stays smooth, and a new picture may need a moment until everything is in its place. */
const SETTLE_MS = 900;
/** The jumps on the start screen are smooth as long as somebody is likely to look at them. */
const LIVELY_MS = 15000;

/**
 * How often the picture is drawn. A phone gets warm from drawing, and the menus cost nearly as much as a climb: 120 times a
 * second on a screen of 120 Hz. Whoever only reads does not need that.
 */
export class Pace {
  private drawn = -Infinity;
  private phase: Phase = 'menu';
  private since = 0;
  private bank = 0;
  /** Refreshes since the last picture. */
  private passed = 0;
  readonly refresh = new Refresh();
  /** The start screen is on top and something moves there. */
  lively = false;

  /** Something changed: draw at once, and for a moment as usual. */
  wake(now: number): void { this.since = now; this.drawn = -Infinity; }

  /** `fast`: a climb takes every refresh of the screen, otherwise 60 a second. */
  gap(phase: Phase, now: number, battery: boolean, fast = true): number {
    const climb = battery || !fast ? FULL : 0;
    if (phase === 'running' || phase === 'countdown') return climb;
    const settled = now - this.since > SETTLE_MS;
    if (phase === 'menu') return this.lively && !battery && now - this.since < LIVELY_MS ? FULL : HALF;
    if (phase === 'over') return settled ? HALF : climb;
    return phase === 'paused' && settled ? STILL : HALF;
  }

  /** Every so many refreshes there is a picture. */
  every(gap: number): number { const { ms } = this.refresh; return ms ? Math.max(1, Math.floor(gap / ms + ROUND_UP)) : 1; }

  /**
   * Is this refresh of the screen worth a picture? Counted in refreshes, not in time: on a screen of 120 Hz every second one, always.
   * Times are too uneven for that, they gave 66 pictures a second with gaps of one, two and three refreshes.
   */
  due(phase: Phase, now: number, battery: boolean, fast = true): boolean {
    if (phase !== this.phase) { this.phase = phase; this.wake(now); }
    const gap = this.gap(phase, now, battery, fast), known = this.refresh.ms > 0 && gap < STILL;
    this.passed += this.refresh.add(now);
    // The clock of the page may run back or stand still for a long time: `drawn` tells it.
    if (this.drawn > 0 && (known ? this.passed < this.every(gap) : now - this.drawn < gap - SLACK)) return false;
    this.drawn = now;
    this.passed = 0;
    return true;
  }

  /** Steps of 60 Hz for what moves outside a climb, so it is equally fast on every screen. */
  idle(ms: number): number {
    this.bank += Math.min(ms, 100);
    const steps = Math.floor(this.bank * (STEP_HZ / 1000) + 1e-6);
    this.bank -= (steps * 1000) / STEP_HZ;
    return steps;
  }
}
