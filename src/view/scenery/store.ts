
import type { Painter, Pixels } from './painter';
import type { Order } from './painting';

/** One picture to be made: `draw` paints all of it, every time in the same way. `from`, `to`: only these rows of pixels are needed now. `finish`: once at the end, for what needs the whole picture. */
export interface Picture { width: number; height: number; draw: (c: CanvasRenderingContext2D, from?: number, to?: number) => void; finish?: (c: CanvasRenderingContext2D) => void }
/** Where finished pictures go. In the game: textures of Phaser. */
export interface Shelf { put(key: string, canvas: HTMLCanvasElement): void; drop(key: string): void; /** A place for pixels that come row by row. */ open?(width: number, height: number): Place }
export interface Place { rows(y: number, rows: number, data: Uint8Array): void; done(key: string): void; cancel(): void }
/** Somebody else paints, and what to tell them. */
export interface Help { painter: Pick<Painter, 'able' | 'ask'>; order: (key: string) => Order }
export type Describe = (key: string) => Picture;

/** Rows of pixels painted at once: how many to begin with, at least and at most. */
const SLICE = 40, THIN = 16, THICK = 160;
/** A strip should take about this long, ms. Pictures with much blur are ten times slower than others. */
const STRIP_MS = 1.5;
/** Bytes handed to the graphics card in one portion: about 100 rows of a picture as wide as the screen. */
const BYTES = 256 * 1024;

interface Job { key: string; canvas: HTMLCanvasElement; c: CanvasRenderingContext2D; picture: Picture; row: number; slice: number; finished: boolean }
/** A picture painted by somebody else. No pixels: it is still being painted. */
interface Sent { key: string; pixels: Pixels | null; place: Place | null; row: number }

/**
 * Pictures of the scenery. The next zone is made in small portions long before it is seen, and zones left behind are given back.
 * A portion is one strip of a picture: the drawing runs again and only the strip is painted. Handing a finished picture over
 * to the graphics card is a portion of its own.
 */
export class PictureStore {
  private readonly ready = new Set<string>();
  private wanted: readonly string[] = [];
  private job: Job | null = null;
  private sent: Sent | null = null;
  /** Portions done so far, for diagnostics. */
  portions = 0;

  constructor(private readonly shelf: Shelf, private describe: Describe, private readonly canvas: () => HTMLCanvasElement = () => document.createElement('canvas'), private readonly clock: () => number = () => performance.now(), private help: Help | null = null) {}

  /** New sizes: nothing made before fits. */
  restart(describe: Describe, help: Help | null = this.help): void {
    this.describe = describe;
    this.help = help;
    this.unsend();
    for (const key of this.ready) this.shelf.drop(key);
    this.ready.clear();
    this.job = null;
  }

  has(key: string): boolean { return this.ready.has(key); }
  get done(): boolean { return this.wanted.every((k) => this.ready.has(k)); }
  get count(): number { return this.ready.size; }

  /** What will be needed, in this order. The rest is given back, except what is still on the screen. */
  want(keys: readonly string[], onScreen: (key: string) => boolean = () => false): void {
    this.wanted = [...new Set(keys)];
    for (const key of [...this.ready]) if (!this.wanted.includes(key) && !onScreen(key)) { this.shelf.drop(key); this.ready.delete(key); }
    if (this.job && !this.wanted.includes(this.job.key)) this.job = null;
    if (this.sent && !this.wanted.includes(this.sent.key)) this.unsend();
  }

  /** Nobody will ask for more: a half-filled place is given back. */
  leave(): void { this.unsend(); this.job = null; }
  private unsend(): void {
    this.sent?.place?.cancel();
    this.sent = null;
  }
  /** Asks the painter, or takes over a few rows of what he has painted. False: nothing to do in this moment. */
  private receive({ painter, order }: Help, open: NonNullable<Shelf['open']>): boolean {
    const { sent } = this;
    if (!sent) {
      const key = this.wanted.find((k) => !this.ready.has(k));
      if (key === undefined) return false;
      const mine: Sent = this.sent = { key, pixels: null, place: null, row: 0 };
      painter.ask(order(key), (pixels) => { mine.pixels = pixels; });
      return false;
    }
    const { pixels } = sent;
    if (!pixels) return false;
    this.portions++;
    sent.place ??= open(pixels.width, pixels.height);
    if (sent.row >= pixels.height) {
      sent.place.done(sent.key);
      this.ready.add(sent.key);
      this.sent = null;
      return true;
    }
    const line = pixels.width * 4, rows = Math.min(pixels.height - sent.row, Math.max(1, Math.floor(BYTES / line)));
    sent.place.rows(sent.row, rows, pixels.data.subarray(sent.row * line, (sent.row + rows) * line));
    sent.row += rows;
    return true;
  }

  /** One portion of work. False: nothing to do now. */
  portion(): boolean {
    const { job, help, shelf } = this;
    if (!job && help && shelf.open) {
      if (help.painter.able) return this.receive(help, shelf.open);
      // He has given up. Whatever has already come is still good.
      if (this.sent?.pixels) return this.receive(help, shelf.open);
      this.unsend();
    }
    if (job) {
      this.portions++;
      const { canvas, c, picture } = job;
      if (job.row >= canvas.height) {
        if (picture.finish && !job.finished) { job.finished = true; picture.finish(c); c.getImageData(0, 0, 1, 1); return true; }
        this.shelf.put(job.key, canvas);
        this.ready.add(job.key);
        this.job = null;
        return true;
      }
      const height = Math.min(job.slice, canvas.height - job.row), start = this.clock();
      c.save();
      c.beginPath();
      c.rect(0, job.row, canvas.width, height);
      c.clip();
      picture.draw(c, job.row, job.row + height);
      c.restore();
      // Drawings may leave the canvas turned or scaled.
      c.setTransform(1, 0, 0, 1, 0, 0);
      // Browsers only note down what to paint and do all of it when the picture is used. Reading one point makes them do this strip now.
      c.getImageData(0, job.row, 1, 1);
      job.row += height;
      const took = this.clock() - start;
      if (took > STRIP_MS * 1.6) job.slice = Math.max(THIN, job.slice >> 1);
      else if (took < STRIP_MS * 0.6) job.slice = Math.min(THICK, job.slice * 2);
      return true;
    }
    const key = this.wanted.find((k) => !this.ready.has(k));
    if (key === undefined) return false;
    this.open(key);
    return true;
  }

  /** Everything at once: only before a climb. */
  finish(keys: readonly string[]): void {
    for (const key of keys) {
      if (this.ready.has(key)) continue;
      // No time to wait for somebody else.
      if (this.sent?.key === key) this.unsend();
      if (this.job?.key !== key) this.open(key);
      // No reason for strips here.
      if (this.job && this.job.row === 0) { this.job.picture.draw(this.job.c); this.job.row = this.job.canvas.height; }
      while (this.job) this.portion();
    }
  }

  private open(key: string): void {
    const picture = this.describe(key), canvas = this.canvas();
    canvas.width = Math.max(1, Math.round(picture.width));
    canvas.height = Math.max(1, Math.round(picture.height));
    const c = canvas.getContext('2d', { willReadFrequently: true });
    if (c) this.job = { key, canvas, c, picture, row: 0, slice: SLICE, finished: false };
    else this.ready.add(key);
  }
}
