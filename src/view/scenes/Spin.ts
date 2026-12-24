const TURN = Math.PI * 2;

/** Flips and rolls. Only an angle for drawing: collisions know nothing about it. */
export class Spin {
  angle = 0;
  /** 0 upright, 1 tucked into a ball. */
  tuck = 0;
  private from = 0;
  private to = 0;
  private t = 0;
  private steps = 0;
  private deep = 0;

  get active(): boolean { return this.t < this.steps; }

  /** Starts from the current angle and always ends upright. */
  start(turns: number, seconds: number, deep: number): void {
    // Drop whole turns, then the rest of an interrupted flip becomes a part of the new one.
    this.from = this.angle % TURN;
    this.to = turns * TURN;
    this.t = 0;
    this.steps = Math.max(1, Math.round(seconds * 60));
    this.deep = deep;
  }
  /** Landing in the middle of a flip: finish it quickly, the shorter way. */
  settle(): void {
    if (!this.active) return;
    const now = this.angle;
    this.from = now;
    this.to = Math.round(now / TURN) * TURN;
    this.t = 0;
    this.steps = 7;
  }
  reset(): void { this.angle = this.tuck = this.t = this.steps = 0; }

  step(): void {
    if (!this.active) { this.angle = 0; this.tuck = 0; return; }
    this.t++;
    const k = this.t / this.steps;
    // Quick at first, slowing down to land on the feet.
    this.angle = this.from + (this.to - this.from) * (1 - (1 - k) * (1 - k));
    this.tuck = this.deep * Math.sin(Math.PI * k);
    if (!this.active) this.angle = 0;
  }
}
