import { AIR } from '../core/movement';
import type { PlayerState } from '../core/simulation';

/** Hints of the first climb, in this order. */
export const TIPS = ['run', 'jump', 'high', 'combo', 'wall'] as const;
export type Tip = (typeof TIPS)[number];

/** Steps: a hint stays at least so long, and so long after the player has done it. */
const LEAST = 70, PRAISE = 45;
/** Who climbs this high needs no hints. */
export const ENOUGH = 25;

/** Decides which hint is on. It only watches: the climb never waits for it. */
export class Tips {
  /** Null: nothing to show. */
  now: Tip | null = null;
  /** The player has just done what the hint says. */
  done = false;
  /** All of them were learned, or are not needed any more. */
  finished = false;
  private at = -1;
  private age = 0;
  private readonly learned = new Set<Tip>();
  private wallTicks = 0;

  constructor(on: boolean) { if (on) this.next(); else this.finished = true; }

  /** Once per simulation step. */
  step(p: PlayerState): void {
    if (this.finished) return;
    if (Math.abs(p.vx) > 4) this.learned.add('run');
    if (p.floor !== AIR && p.topFloor > 0) this.learned.add('jump');
    if (p.comboJumps >= 1) this.learned.add('high');
    if (p.comboJumps >= 2) this.learned.add('combo');
    if (p.wallTicks > this.wallTicks) this.learned.add('wall');
    this.wallTicks = p.wallTicks;
    this.age++;
    if (p.topFloor >= ENOUGH) { this.skip(); return; }
    if (!this.done && this.age >= LEAST && this.learned.has(this.now!)) { this.done = true; this.age = 0; }
    else if (this.done && this.age >= PRAISE) this.next();
  }
  skip(): void { this.finished = true; this.now = null; }

  private next(): void {
    // What the player already does without being told is left out.
    do this.at++; while (this.at < TIPS.length && this.learned.has(TIPS[this.at]!));
    this.age = 0;
    this.done = false;
    this.now = TIPS[this.at] ?? null;
    if (!this.now) this.finished = true;
  }
}
