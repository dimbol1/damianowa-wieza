import { Kind } from '../core/elements';
import { AIR } from '../core/movement';
import { is } from '../core/powers';
import type { PlayerState } from '../core/simulation';
import { platformAt } from '../core/tower';

/** What missions count besides the result. Only reads the core state, so it can never change a run. */
export class RunStats {
  jumps = 0;
  bounces = 0;
  kicks = 0;
  springs = 0;
  /** The most floors gained by one jump. */
  high = 0;
  private floor = AIR;
  private vy = 0;
  private wallTicks = 0;
  private kicked = 0;
  private lastFloor = 0;
  private rescues = 0;
  private undo = 0;
  private power = 0;

  constructor(private readonly seed: number, p: PlayerState) { this.remember(p); }

  /** After every step of the simulation. */
  step(p: PlayerState): void {
    if (p.alive === 0) return;
    // A beat of the wings is no jump. The strike of the clock is one.
    if (p.power > this.power && !is(p, 'owl')) { this.remember(p); return; }
    if (p.wallTicks > this.wallTicks) this.bounces++;
    if (p.kicked > this.kicked) this.kicks++;
    // Pulled up by the rope: that is no jump.
    else if (p.rescues > this.rescues || p.undo < this.undo) { this.remember(p); return; }
    else if (p.floor === AIR && p.vy > 0 && (this.floor !== AIR || this.vy <= 0)) {
      this.jumps++;
      if (this.lastFloor !== AIR && platformAt(this.seed, this.lastFloor).kind === Kind.Spring) this.springs++;
    } else if (p.floor !== AIR && this.floor === AIR && this.lastFloor !== AIR) this.high = Math.max(this.high, p.floor - this.lastFloor);
    this.remember(p);
  }
  private remember(p: PlayerState): void {
    this.floor = p.floor;
    this.vy = p.vy;
    this.wallTicks = p.wallTicks;
    this.kicked = p.kicked;
    this.lastFloor = p.lastFloor;
    this.rescues = p.rescues;
    this.undo = p.undo;
    this.power = p.power;
  }
}
