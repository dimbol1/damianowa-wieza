/** Usual screen refresh times and how far a measured frame may be from them. */
const RATES = [[1000 / 60, 4], [1000 / 120, 2.4], [1000 / 90, 1.2], [1000 / 30, 5]] as const;
const USUAL = RATES[0][0];
/** One refresh of a 120 Hz screen: so much a 60 Hz frame may come too late, and the next one too early. */
const SHIFT = USUAL / 2;
/** Frames in which the picture is known to run at 60 Hz, not at 120 or 40. */
const STEADY = 0.75;

/**
 * Browsers report frame times a millisecond or more off, although the screen shows frames evenly.
 * Used directly, that makes fast movement tremble. This gives even times that still add up to the real ones.
 *
 * A 120 Hz screen also shows a 60 Hz game one refresh late from time to time: 25 ms, then 8 ms, together two usual frames.
 * With `pairs` both count as usual ones. The difference is only borrowed: the second frame gives it back, and when it does
 * not come, the debt is paid in small portions.
 */
export class FrameTime {
  pairs = true;
  private debt = 0;
  /** Share of 60 Hz frames lately. */
  private steady = 0;

  next(measured: number): number {
    const usual = Math.abs(measured - USUAL) < RATES[0][1];
    const shifted = this.pairs && !usual && this.steady > STEADY && Math.abs(Math.abs(measured - USUAL) - SHIFT) < SHIFT / 2
      && Math.abs(this.debt + measured - USUAL) < SHIFT * 1.5;
    this.steady += ((usual ? 1 : 0) - this.steady) * 0.06;
    if (shifted) {
      this.debt += measured - USUAL;
      return USUAL;
    }
    let even = 0;
    for (const [ms, tolerance] of RATES) if (Math.abs(measured - ms) < tolerance) { even = ms; break; }
    if (!even) {
      // Nothing usual: the real time, and all that is still owed from a pair.
      const owed = Math.abs(this.debt) > 2 ? this.debt : 0, given = Math.max(0, measured + owed);
      this.debt = owed ? measured + owed - given : 0;
      return given;
    }
    this.debt += measured - even;
    // Pay the difference back in portions too small to be seen.
    const part = Math.max(-0.4, Math.min(0.4, this.debt * 0.05));
    this.debt -= part;
    return even + part;
  }
}
