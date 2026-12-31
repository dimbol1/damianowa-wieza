/** Upper ends of the groups of frame times, ms: 1, 2, 3 and 4 refreshes of a 120 Hz screen, and more. */
const EDGES = [12.5, 20.8, 29.2, 37.5] as const;
const NAMES = ['8', '17', '25', '33', '50+'] as const;
/** The same for all refreshes of the screen: a phone may change from 120 to 80 or 60 a second on its own. */
const SCREEN_EDGES = [7, 10.4, 14.6, 20.8, 29.2] as const, SCREEN_NAMES = ['<7', '8', '12', '17', '25', '33+'] as const;
const EARLY = 0, USUAL = 1, SHIFTED = 2;
/** Our own work in the frame before, ms. A screen of 120 Hz gives 8 ms, so more work than that may cost a refresh. */
const WORK = [4, 8] as const;
const WORK_NAMES = ['<4', '4-8', '8+'] as const;
/** What may cost time and has nothing to do with the picture. */
export const CAUSES = ['land', 'touch', 'load', 'save', 'gate', 'song'] as const;
export type Cause = (typeof CAUSES)[number];
/** An event may delay the frame in which it happens and the next two. */
const REACH = 3;
interface Count { frames: number; late: number }
/** Touches, the most telling first, and frames without any. */
const FINGERS = ['jump', 'hand', 'other', 'rest'] as const;
/** The ways to listen to fingers, see `WAYS`. */
const LISTENING = ['touch', 'plate', 'point'] as const;
/** Longer than this a frame came later than the eye expects. */
const LATE_MS = EDGES[1];
/** A long evening is told in parts of five minutes of climbing: a phone that gets hot slows down from part to part. */
const PART_MS = 5 * 60 * 1000;
/** The first part and the last ones: more would not fit into one line of a phone. */
const LAST_PARTS = 3;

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
  /** Every refresh of the screen in a climb, also those without a picture. */
  private readonly screen = new Uint32Array(SCREEN_NAMES.length);
  private refreshed = -1;
  /** Pictures shown for one refresh of the screen, two, three, and more: what the eye sees, whatever the times say. */
  private readonly held = new Uint32Array(4);
  private readonly near = CAUSES.map(() => ({ at: -99, frames: 0, late: 0, busy: 0 }));
  /** Frames with much work of our own in this run. */
  private busy = 0;
  /** Frames after little, more and much work of our own, in all runs since the page was opened. */
  private readonly work = WORK_NAMES.map(() => ({ frames: 0, late: 0 }));
  /** Usual frames that did not move the game by exactly one step: these would be our own stutter. */
  private uneven = 0;

  /** Which way to listen to fingers is in use. All are compared in all climbs since the page was opened. */
  way = 0;
  private readonly fingers = FINGERS.map(() => ({ at: -99, ways: LISTENING.map((): Count => ({ frames: 0, late: 0 })) }));
  finger(what: 'jump' | 'hand' | 'other'): void { this.fingers[FINGERS.indexOf(what)]!.at = this.frames; }

  /** All climbs since the page was opened. The last part is still running. */
  private readonly parts = [{ ms: 0, frames: 0, late: 0, own: 0 }];

  reset(): void {
    this.groups.fill(0);
    this.frames = this.late = this.pairs = this.turned = this.uneven = this.busy = 0;
    this.last = this.refreshed = -1;
    this.screen.fill(0);
    this.held.fill(0);
    for (const f of this.fingers) f.at = -99;
    for (const n of this.near) { n.at = -99; n.frames = 0; n.late = n.busy = 0; }
  }
  /** `climbs`: only then it counts. */
  refresh(now: number, climbs: boolean): void {
    const ms = now - this.refreshed, first = this.refreshed < 0;
    this.refreshed = climbs ? now : -1;
    if (first || !climbs) return;
    let group = 0;
    while (group < SCREEN_EDGES.length && ms > SCREEN_EDGES[group]!) group++;
    this.screen[group]!++;
  }
  mark(cause: Cause): void { this.near[CAUSES.indexOf(cause)]!.at = this.frames; }

  /** `own`: our own work in the frame before, `steps`: how far this frame moves the game, `shown`: refreshes since the picture before. */
  add(ms: number, own = 0, steps = 1, shown = 0): void {
    if (shown) this.held[Math.min(4, shown) - 1]!++;
    this.frames++;
    let group = 0;
    while (group < EDGES.length && ms > EDGES[group]!) group++;
    this.groups[group]!++;
    if (group === USUAL && steps !== 1) this.uneven++;
    // Every frame belongs to one pair at most.
    if (this.last === SHIFTED && group === EARLY) { this.pairs++; this.last = -1; }
    else if (this.last === EARLY && group === SHIFTED) { this.turned++; this.last = -1; }
    else this.last = group;
    const late = ms > LATE_MS;
    if (late) this.late++;
    let part = this.parts[this.parts.length - 1]!;
    if (part.ms >= PART_MS) {
      part = { ms: 0, frames: 0, late: 0, own: 0 };
      this.parts.push(part);
      // The first one stays, it is what the others are compared with.
      if (this.parts.length > LAST_PARTS + 1) this.parts.splice(1, 1);
    }
    part.ms += ms;
    part.frames++;
    part.own += own;
    if (late) part.late++;
    const w = this.work[own < WORK[0] ? 0 : own < WORK[1] ? 1 : 2]!;
    w.frames++;
    if (late) w.late++;
    // `own` is the work of the frame before, and so are its marks.
    if (own >= WORK[1]) { this.busy++; for (const n of this.near) if (this.frames - n.at === 1) n.busy++; }
    // A frame belongs to one kind only.
    const way = (this.fingers.find((f) => this.frames - f.at <= REACH) ?? this.fingers[FINGERS.length - 1]!).ways[this.way]!;
    way.frames++;
    if (late) way.late++;
    for (const n of this.near) if (this.frames - n.at <= REACH) { n.frames++; if (late) n.late++; }
  }

  /** Frames a second / late ones of 1000 / our own work in ms, for every five minutes of climbing. */
  long(): string {
    return `5min fps/late/own ${this.parts.map(({ ms, frames, late, own }) => (frames ? `${Math.round((frames * 1000) / ms)}/${Math.round((late * 1000) / frames)}/${(own / frames).toFixed(1)}` : '-')).join(' ')}`;
  }

  /** Late ones of all frames after each kind of touch. */
  private fingersOf(way: number): string {
    return FINGERS.map((n, i) => { const { late, frames } = this.fingers[i]!.ways[way]!; return `${n} ${late}/${frames}`; }).join(' ');
  }

  /** Late frames per 1000 after every cause, next to the usual share: a much higher number points at the cause. */
  report(): string {
    const share = (late: number, frames: number): string => (frames ? ((late * 1000) / frames).toFixed(0) : '-');
    return `screen ${SCREEN_NAMES.map((n, i) => `${n}:${this.screen[i]}`).join(' ')}\nrefreshes 1:${this.held[0]} 2:${this.held[1]} 3:${this.held[2]} 4+:${this.held[3]}\nms ${NAMES.map((n, i) => `${n}:${this.groups[i]}`).join(' ')}\npairs 25+8: ${this.pairs} of ${this.groups[SHIFTED]}  8+25: ${this.turned}  uneven ${this.uneven}\n`
      + `late ${share(this.late, this.frames)}: ${CAUSES.map((c, i) => `${c} ${share(this.near[i]!.late, this.near[i]!.frames)}`).join(' ')}\n`
      + `own ms: ${this.work.map((w, i) => `${WORK_NAMES[i]} ${w.late}/${w.frames}=${share(w.late, w.frames)}`).join('  ')}\n`
      + `own 8+ ${this.busy}: ${CAUSES.map((c, i) => `${c} ${this.near[i]!.busy}`).join(' ')}\n`
      + LISTENING.map((n, i) => `${n} ${this.fingersOf(i)}`).join('\n');
  }
}
