import { STEP_HZ } from '../core/config';
import type { Phase } from './session';

/** Least time between two pictures, ms. 0: as often as the screen shows them. */
const HALF = 1000 / 30, FULL = 1000 / 60;
/** Nothing moves in a pause, so it is hardly ever drawn. */
const STILL = 500;
/** Browsers report times unevenly, and a 90 Hz screen must not fall to 45. */
const SLACK = 6;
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

  /** Is this refresh of the screen worth a picture? */
  due(phase: Phase, now: number, battery: boolean, fast = true): boolean {
    if (phase !== this.phase) { this.phase = phase; this.wake(now); }
    if (now - this.drawn < this.gap(phase, now, battery, fast) - SLACK) return false;
    this.drawn = now;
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
