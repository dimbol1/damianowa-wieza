import { MAX_GAP_MS, STEP_HZ } from './config';

const STEP_MS = 1000 / STEP_HZ;
/** One refresh of a 120 Hz screen: screens of 30, 60 and 120 Hz show frames a whole number of these long. */
const HALF_MS = STEP_MS / 2;
/** How far from whole refreshes a frame may be, and how fast the clock is pulled, ms a frame: at most 0.6% of its speed. */
const WHOLE_MS = 0.9, PULL_MS = 0.1;

/** Turns uneven frame times into whole 60 Hz steps. Time is always passed in. */
export class FixedStep {
  /** A quarter of a step, see `settle`. */
  private bank = HALF_MS / 2;

  /** Returns the number of steps to run, or -1 when the gap was too long and the game should pause. */
  advance(elapsedMs: number): number {
    if (elapsedMs > MAX_GAP_MS) {
      this.reset();
      return -1;
    }
    this.bank += elapsedMs;
    // The epsilon keeps 60 Hz displays at a steady one step per frame.
    const steps = Math.floor((this.bank + 1e-6) / STEP_MS);
    this.bank = Math.max(0, this.bank - steps * STEP_MS);
    this.settle(elapsedMs);
    return steps;
  }

  /**
   * Keeps what is left in the bank half-way between two refreshes. With nothing left, a frame a hair shorter than a step gets
   * no step and the next one gets two, and on a 60 Hz screen that went on all the time.
   */
  private settle(elapsedMs: number): void {
    const refreshes = Math.floor(elapsedMs / HALF_MS + 0.5), off = elapsedMs - refreshes * HALF_MS;
    if (refreshes < 1 || off > WHOLE_MS || off < -WHOLE_MS) return;
    const middle = (this.bank < HALF_MS ? 0.5 : 1.5) * HALF_MS;
    this.bank += Math.max(-PULL_MS, Math.min(PULL_MS, middle - this.bank));
  }

  /** Interpolation factor between the previous and the current state. */
  get alpha(): number {
    return Math.min(1, this.bank / STEP_MS);
  }

  reset(): void {
    this.bank = HALF_MS / 2;
  }
}
