/** Photosensitive safety: no more than this many flashes in any second. */
export const MAX_FLASHES = 2;
const SECOND = 60;

/** Every bright effect asks here first. Refused ones play without their flash. */
export class FlashGuard {
  private readonly times = new Float64Array(MAX_FLASHES).fill(-Infinity);
  private at = 0;
  private now = 0;

  constructor(public enabled = true) {}

  reset(): void { this.now += SECOND; }
  /** Once per simulation step. */
  step(): void { this.now++; }
  /** True: flash now, it is counted. */
  allow(): boolean {
    if (!this.enabled || this.now - this.times[this.at]! <= SECOND) return false;
    this.times[this.at] = this.now;
    this.at = (this.at + 1) % MAX_FLASHES;
    return true;
  }
}

/** [time ms, brightness] of the logo when it comes on. A short flicker, at most 2 flashes in any second. */
export const SIGN_FLICKER = {
  name: [[0, 0], [250, 1], [330, 0.3], [620, 1]],
} as const;
