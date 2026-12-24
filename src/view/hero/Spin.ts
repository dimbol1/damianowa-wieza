import { clamp01, PIKE, STAR, TUCK, type Pose } from './poses';

const TURN = Math.PI * 2;
/** Shares of a flip spent on curling up and on opening for the landing. */
const CURL = 0.14, OPEN = 0.24;

/** Flips, rolls and twists. Only angles for drawing: collisions know nothing about them. */
export class Spin {
  angle = 0;
  /** Turn around the long axis of the body. */
  twist = 0;
  /** 0 upright, 1 fully in the shape of the figure. */
  tuck = 0;
  shape: Pose = TUCK;
  /** A roll keeps touching the ground. */
  roll = false;
  private from = 0;
  private to = 0;
  private twists = 0;
  private t = 0;
  private steps = 0;
  private figure = 0;

  get active(): boolean { return this.t < this.steps; }

  /** Starts from the current angle and always ends upright. `rich`: allowed to show harder figures. */
  flip(turns: number, seconds: number, rich: number): void {
    this.begin(turns, seconds);
    this.figure++;
    // Every flight looks different from the one before it.
    const f = this.figure % 4;
    this.shape = rich >= 2 && f === 1 ? STAR : rich >= 1 && f === 3 ? PIKE : TUCK;
    this.twists = rich >= 3 && f === 1 ? 1 : rich >= 5 && f === 2 ? 2 : 0;
  }
  rollOver(way: number, seconds: number): void {
    this.begin(way, seconds);
    this.shape = TUCK;
    this.twists = 0;
    this.roll = true;
  }
  /** A slow jump turns only around itself, like a dancer. */
  pirouette(seconds: number): void {
    this.begin(0, seconds);
    this.shape = STAR;
    this.twists = 1;
  }
  private begin(turns: number, seconds: number): void {
    // Drop whole turns, then the rest of an interrupted flip becomes a part of the new one.
    this.from = this.angle % TURN;
    this.to = turns * TURN;
    this.t = 0;
    this.steps = Math.max(1, Math.round(seconds * 60));
    this.roll = false;
  }
  /** Landing in the middle of a flip: finish it quickly, the shorter way. */
  settle(): void {
    if (!this.active) return;
    this.from = this.angle;
    this.to = Math.round(this.angle / TURN) * TURN;
    this.twists = 0;
    this.t = 0;
    this.steps = 7;
    this.roll = false;
  }
  reset(): void {
    this.angle = this.tuck = this.twist = this.t = this.steps = 0;
    this.roll = false;
  }

  step(): void {
    if (!this.active) { this.angle = this.tuck = this.twist = 0; this.roll = false; return; }
    this.t++;
    const k = this.t / this.steps, ease = k * k * (3 - 2 * k);
    // A flip starts at once and slows down to land on the feet; a curled body turns faster than an open one.
    this.angle = this.from + (this.to - this.from) * (this.roll ? k : 0.55 * (1 - (1 - k) * (1 - k)) + 0.45 * ease);
    this.twist = this.twists * TURN * ease;
    this.tuck = this.roll ? clamp01(k / 0.12) * clamp01((1 - k) / 0.2) : clamp01(k / CURL) * clamp01((1 - k) / OPEN);
    if (!this.active) this.angle = this.twist = 0;
  }
}
