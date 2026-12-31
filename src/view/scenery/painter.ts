import type { Answer, Ask, Order } from './painting';

export interface Pixels { width: number; height: number; data: Uint8Array }
/** The part of a Worker that is needed here. */
export interface Hand { postMessage(ask: Ask): void; onmessage: ((e: MessageEvent<Answer>) => void) | null; onerror: ((e: ErrorEvent) => void) | null; terminate(): void }
/** No answer for so long: the page paints itself again, ms. Only time in which the game runs counts, in pieces of `PIECE` at most: a sleeping phone paints nothing. */
const PATIENCE = 8000, PIECE = 100;

function hire(): Hand | null {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
  try { return new Worker(new URL('./painter.worker.ts', import.meta.url), { type: 'module' }) as unknown as Hand; } catch { return null; }
}

/**
 * Has pictures painted by another thread. Painting on the page itself stopped the game for 8 ms and more on an iPhone, however little was painted:
 * a canvas lives in another process there, and the game waited for it. An old phone without this paints as before.
 */
export class Painter {
  private hand: Hand | null;
  private ready = false;
  private next = 1;
  private readonly waiting = new Map<number, { waited: number; done: (p: Pixels) => void }>();
  private seen = 0;
  /** For diagnostics. */
  state = 'starts';

  constructor(make: () => Hand | null = hire, private readonly clock: () => number = () => performance.now()) {
    this.hand = make();
    if (!this.hand) { this.state = 'none'; return; }
    this.hand.onerror = () => this.quit('error');
    this.hand.onmessage = ({ data }) => {
      if ('ready' in data) { this.ready = true; this.state = 'on'; return; }
      if ('failed' in data) { this.quit(data.failed); return; }
      const w = this.waiting.get(data.id);
      this.waiting.delete(data.id);
      w?.done(data);
    };
  }
  /** Can it be asked? */
  get able(): boolean {
    const now = this.clock(), gone = Math.min(PIECE, Math.max(0, now - this.seen));
    this.seen = now;
    for (const w of this.waiting.values()) if ((w.waited += gone) > PATIENCE) { this.quit('slow'); break; }
    return this.ready;
  }
  /** The answer comes later, never at once. */
  ask(order: Order, done: (p: Pixels) => void): void {
    const id = this.next++;
    this.waiting.set(id, { waited: 0, done });
    this.hand?.postMessage({ id, order });
  }
  private quit(why: string): void {
    this.state = `off, ${why.slice(0, 40)}`;
    this.ready = false;
    this.waiting.clear();
    this.hand?.terminate();
    this.hand = null;
  }
}
