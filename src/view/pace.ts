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
/** Screens of phones and computers. The measured rate goes to the nearest one, when it is as near as this. */
const RATES = [60, 80, 90, 120, 144] as const, NEAR = 0.07;
/** So many refreshes of real time ahead of the even clock, after a long gap, mean that one was lost. Less is only uneven: an iPhone gives 5 to 12 ms for 8.3. */
const LOST = 1.68, LONG_GAP = 1.4;
/** Gaps longer than this are left out when the rate is measured. */
const CUT = 1.9;
/** After a lost refresh an iPhone calls quickly several times (25, 4 and 4 ms). So many calls after it one may belong to no refresh of its own, when real time is as little ahead as this. */
const RUSH = 3, NONE = 0.35;

/**
 * Tells how often the screen shows a picture, and counts its refreshes. The browser calls once for every refresh, but the times it
 * tells are so uneven that nothing is concluded from a single one, except when it is so long that a refresh must have been lost.
 */
export class Refresh {
  private readonly times = new Float64Array(SEEN);
  private count = 0;
  private last = -1;
  /** The real time ahead of the even one, ms. */
  private debt = 0;
  /** Calls left in which one may count for nothing. */
  private rush = 0;
  /** Time between two refreshes, ms. 0: not known yet. */
  ms = 0;
  /** Even time since the call before: whole refreshes, and a part of the debt too small to be seen. */
  span = 0;

  /** Every refresh, also one that is not drawn. Returns how many have passed since the one before: more than 1 when some were lost, 0 for a hurried call right after that. */
  add(now: number): number {
    const gone = now - this.last, first = this.last < 0;
    this.last = now;
    this.span = Math.max(0, gone);
    if (first || gone <= 0 || gone > AWAY_MS) { this.debt = this.rush = 0; return 1; }
    this.times[this.count++ % SEEN] = gone;
    if (this.count >= ENOUGH && (this.count < SEEN || this.count % 8 === 0)) this.measure();
    const { ms } = this;
    if (!ms) return 1;
    const ahead = (gone + this.debt) / ms, lost = gone > ms * LONG_GAP && ahead > LOST;
    // Counted as a refresh, a hurried call would put the game up to 8 ms ahead of the picture.
    const passed = lost ? Math.max(2, Math.round(ahead)) : this.rush > 0 && ahead < NONE ? 0 : 1;
    this.rush = lost ? RUSH : Math.max(0, this.rush - 1);
    this.debt += gone - passed * ms;
    const part = Math.max(-0.4, Math.min(0.4, this.debt * 0.05));
    this.debt -= part;
    this.span = passed * ms + part;
    return passed;
  }
  private measure(): void {
    const n = Math.min(SEEN, this.count);
    let ms = 0;
    // The mean, then again without the lost ones. Uneven times cancel each other out in it, in a middle value they do not.
    for (let round = 0; round < 3; round++) {
      let sum = 0, many = 0;
      for (let i = 0; i < n; i++) if (!ms || this.times[i]! < ms * CUT) { sum += this.times[i]!; many++; }
      ms = sum / many;
    }
    for (const hz of RATES) if (Math.abs((ms * hz) / 1000 - 1) < NEAR) { ms = 1000 / hz; break; }
    this.ms = ms;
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
  private time = 0;
  /** The picture drawn now: refreshes and even time since the one before. 0 refreshes: the screen is not known yet. */
  shown = 0;
  span = 0;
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
    this.time += this.refresh.span;
    // The clock of the page may run back or stand still for a long time: `drawn` tells it.
    if (this.drawn > 0 && (known ? this.passed < this.every(gap) : now - this.drawn < gap - SLACK)) return false;
    this.drawn = now;
    this.shown = this.refresh.ms ? this.passed : 0;
    this.span = this.time;
    this.passed = this.time = 0;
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
