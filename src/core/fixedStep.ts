import { MAX_GAP_MS, STEP_HZ } from './config';

const STEP_MS = 1000 / STEP_HZ;

/** Turns uneven frame times into whole 60 Hz steps. Time is always passed in. */
export class FixedStep {
  private bank = 0;

  /** Returns the number of steps to run, or -1 when the gap was too long and the game should pause. */
  advance(elapsedMs: number): number {
    if (elapsedMs > MAX_GAP_MS) {
      this.bank = 0;
      return -1;
    }
    this.bank += elapsedMs;
    // The epsilon keeps 60 Hz displays at a steady one step per frame.
    const steps = Math.floor((this.bank + 1e-6) / STEP_MS);
    this.bank = Math.max(0, this.bank - steps * STEP_MS);
    return steps;
  }

  /** Interpolation factor between the previous and the current state. */
  get alpha(): number {
    return Math.min(1, this.bank / STEP_MS);
  }

  reset(): void {
    this.bank = 0;
  }
}
