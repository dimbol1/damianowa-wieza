import type { TextStore } from './save';

/** How the page ended. `update`, `graphics`: the game loaded it again itself. `asleep`: closed or dropped while out of sight. `sudden`: nobody said goodbye. */
export type End = 'none' | 'normal' | 'asleep' | 'update' | 'graphics' | 'error' | 'sudden';
/** What the page is doing right now. */
export interface State { version: string; phase: string; floor: number; level: string; pictures: number }
interface Page extends State {
  /** Seconds since the page was opened, and those of them spent climbing. */
  open: number; played: number;
  /** `[second, what]`, the newest last. */
  events: [number, string][];
  bye: '' | 'normal' | 'asleep' | 'update' | 'graphics';
}

/** The first name of the game, kept for good: under another key players would lose what they have. */
const KEY = 'damianowa-wieza-skrzynka';
/** Never more than this, so the box always stays below 2 KB. */
const EVENTS = 12, LETTERS = 70;
/** A mistake this short before the end, in seconds, is what ended it. */
const BLAME = 5;
/** Between two notes of a climb, ms. */
const NOTE_EVERY = 10000;

const time = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const text = (v: unknown): string => String(v ?? '').replace(/\s+/g, ' ').slice(0, LETTERS);
const number = (v: unknown): number => (Number.isFinite(v) ? (v as number) : 0);

function read(store: () => TextStore): Page | null {
  try {
    const raw = JSON.parse(store().getItem(KEY) || 'null') as Partial<Page> | null;
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.events)) return null;
    return {
      version: text(raw.version), phase: text(raw.phase), floor: number(raw.floor), level: text(raw.level), pictures: number(raw.pictures), open: number(raw.open), played: number(raw.played),
      events: raw.events.slice(-EVENTS).filter((e) => Array.isArray(e)).map(([at, what]) => [number(at), text(what)]), bye: (['normal', 'asleep', 'update', 'graphics'] as const).find((b) => b === raw.bye) ?? '',
    };
  } catch {
    return null;
  }
}

function endOf(page: Page | null): End {
  if (!page) return 'none';
  if (page.bye) return page.bye;
  return page.events.some(([at, what]) => what.startsWith('error') && page.open - at <= BLAME) ? 'error' : 'sudden';
}

/**
 * A few notes about the page that survive it. When iOS closes a page it gives no reason and no last word, so the next page
 * looks into the box and tells how the one before ended. Apart from the save of the player and of a fixed size.
 */
export class BlackBox {
  /** The page before this one. */
  readonly before: Page | null;
  readonly end: End;
  private readonly events: [number, string][] = [];
  private bye: Page['bye'] = '';
  private readonly born: number;
  private noted = 0;
  private played = 0;

  /** `state`: asked only when something is written. `clock`: ms. */
  constructor(private readonly store: () => TextStore, private readonly state: () => State, private readonly clock: () => number) {
    this.born = this.noted = clock();
    this.before = read(store);
    this.end = endOf(this.before);
  }

  /** Something happened that may matter later. Writes at once. */
  note(what: string): void {
    const last = this.events[this.events.length - 1], short = text(what);
    // The same mistake in every frame must not push out everything else, nor write sixty times a second.
    if (last?.[1] === short && this.seconds() - last[0] < 1) return;
    this.events.push([this.seconds(), short]);
    if (this.events.length > EVENTS) this.events.shift();
    this.write();
  }
  /** Called in every frame of a climb. Writes only now and then. */
  climbing(ms: number): void {
    this.played += ms;
    if (this.clock() - this.noted >= NOTE_EVERY) this.write();
  }
  /** The page goes on purpose. */
  leave(why: Exclude<Page['bye'], ''>): void {
    // Loading the page again also closes it, and a closed page is also out of sight: the first reason counts.
    if (this.bye === 'update' || this.bye === 'graphics' || this.bye === 'normal') return;
    this.bye = why;
    this.write();
  }
  /** It is back in sight, or was not closed after all. */
  back(): void { if (this.bye) { this.bye = ''; this.write(); } }

  /** For the diagnostics: how the page before ended, and its last events with the seconds before the end. */
  report(): string {
    const { before: b, end } = this;
    if (!b) return 'prev: none';
    const last = b.events.slice(-4).map(([at, what]) => `-${Math.max(0, Math.round(b.open - at))}s ${what.slice(0, 22)}`).join(', ');
    return `prev: ${end.toUpperCase()} ${b.version.split(' ')[0]} ${b.phase} @${b.floor} ${b.level}, pictures ${b.pictures}\n  open ${time(b.open)}, played ${time(b.played)}\n  ${last || 'no events'}`;
  }

  private seconds(): number { return Math.round((this.clock() - this.born) / 1000); }
  private write(): void {
    this.noted = this.clock();
    const { version, phase, floor, level, pictures } = this.state();
    const page: Page = { version: text(version), phase: text(phase), floor, level, pictures, open: this.seconds(), played: Math.round(this.played / 1000), events: this.events, bye: this.bye };
    try {
      this.store().setItem(KEY, JSON.stringify(page));
    } catch {
      // No storage: then nothing is known about the page before either.
    }
  }
}
