/** Upper ends of the groups of frame times, ms: 1, 2, 3 and 4 refreshes of a 120 Hz screen, and more. */
const EDGES = [12.5, 20.8, 29.2, 37.5] as const;
const NAMES = ['8', '17', '25', '33', '50+'] as const;
const EARLY = 0, SHIFTED = 2;
/** What may cost time and has nothing to do with the picture. */
export const CAUSES = ['land', 'mute', 'touch', 'load', 'save'] as const;
export type Cause = (typeof CAUSES)[number];
/** An event may delay the frame in which it happens and the next two. */
const REACH = 3;
/** Longer than this a frame came later than the eye expects. */
const LATE_MS = EDGES[1];

/**
 * Measures how even the frames of a run are, and what happened just before the late ones. Our own work takes 2 ms of 16,
 * so the reason must be something the phone does after certain events.
 */
export class FrameLog {
  readonly groups = new Uint32Array(NAMES.length);
  frames = 0;
  late = 0;
  /** A frame one refresh late with an early one right behind it: nothing was lost, only shifted. */
  pairs = 0;
  /** The other way round: first too early, then too late. */
  turned = 0;
  /** Group of the frame before, -1: none, or already part of a pair. */
  private last = -1;
  private readonly near = CAUSES.map(() => ({ at: -99, frames: 0, late: 0 }));
  /** Landings with and without a sound in all runs since the page was opened: one run has too few of them. */
  private readonly total = [0, 1].map(() => ({ frames: 0, late: 0 }));

  reset(): void {
    this.total.forEach((t, i) => { t.frames += this.near[i]!.frames; t.late += this.near[i]!.late; });
    this.groups.fill(0);
    this.frames = this.late = this.pairs = this.turned = 0;
    this.last = -1;
    for (const n of this.near) { n.at = -99; n.frames = 0; n.late = 0; }
  }
  mark(cause: Cause): void { this.near[CAUSES.indexOf(cause)]!.at = this.frames; }

  add(ms: number): void {
    this.frames++;
    let group = 0;
    while (group < EDGES.length && ms > EDGES[group]!) group++;
    this.groups[group]!++;
    // Every frame belongs to one pair at most.
    if (this.last === SHIFTED && group === EARLY) { this.pairs++; this.last = -1; }
    else if (this.last === EARLY && group === SHIFTED) { this.turned++; this.last = -1; }
    else this.last = group;
    const late = ms > LATE_MS;
    if (late) this.late++;
    for (const n of this.near) if (this.frames - n.at <= REACH) { n.frames++; if (late) n.late++; }
  }

  /** Late frames per 1000 after every cause, next to the usual share: a much higher number points at the cause. */
  report(): string {
    const share = (late: number, frames: number): string => (frames ? ((late * 1000) / frames).toFixed(0) : '-');
    return `ms ${NAMES.map((n, i) => `${n}:${this.groups[i]}`).join(' ')}\npairs 25+8: ${this.pairs} of ${this.groups[SHIFTED]}  8+25: ${this.turned}\n`
      + `late/1000 all ${share(this.late, this.frames)}: ${CAUSES.map((c, i) => (c === 'mute' ? '' : `${c} ${share(this.near[i]!.late, this.near[i]!.frames)} `)).join('').trimEnd()}\nall runs, landing: ${this.total.map((t, i) => { const n = this.near[i]!, frames = t.frames + n.frames, late = t.late + n.late; return `${i ? 'mute' : 'sound'} ${late} of ${frames} = ${share(late, frames)}`; }).join('  ')}`;
  }
}
