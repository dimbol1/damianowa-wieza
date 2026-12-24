/** Usual screen refresh times and how far a measured frame may be from them. */
const RATES = [[1000 / 60, 4], [1000 / 120, 2.4], [1000 / 90, 1.2], [1000 / 30, 5]] as const;
/**
 * Browsers report frame times a millisecond or more off, although the screen shows frames evenly.
 * Used directly, that makes fast movement tremble. This gives even times that still add up to the real ones.
 * Frames a whole refresh too late (25 ms, then 8) stay as they come: evened out they looked no better on an iPhone.
 */
export class FrameTime {
  private debt = 0;

  next(measured: number): number {
    let even = 0;
    for (const [ms, tolerance] of RATES) if (Math.abs(measured - ms) < tolerance) { even = ms; break; }
    if (!even) { this.debt = 0; return measured; }
    this.debt += measured - even;
    // Pay the difference back in portions too small to be seen.
    const part = Math.max(-0.4, Math.min(0.4, this.debt * 0.05));
    this.debt -= part;
    return even + part;
  }
}
