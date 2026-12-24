import { Button, type InputFrame, type InputSource } from '../core/input';

export interface Finger { id: number; startX: number; x: number; y: number; side: 'left' | 'right' }
const SLIDE_PX = 8;
const MOUSE_ID = -1;
const KEYS: Record<string, number> = {
  ArrowLeft: Button.Left, KeyA: Button.Left, ArrowRight: Button.Right, KeyD: Button.Right,
  Space: Button.Jump, ArrowUp: Button.Jump, KeyW: Button.Jump,
};

/** Touch, mouse and keyboard for one local player. Coordinates are CSS pixels. */
export class ScreenInput implements InputSource {
  readonly fingers: Finger[] = [];
  private keys = 0;
  /** Presses shorter than one step are remembered until the next sample. */
  private latched = 0;

  constructor(private readonly surface: HTMLElement) {
    const opts = { passive: false } as const;
    surface.addEventListener('touchstart', (e) => { e.preventDefault(); for (const t of e.changedTouches) this.down(t.identifier, t.clientX, t.clientY); }, opts);
    surface.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) this.move(t.identifier, t.clientX, t.clientY); }, opts);
    const end = (e: TouchEvent) => { e.preventDefault(); for (const t of e.changedTouches) this.up(t.identifier); };
    surface.addEventListener('touchend', end, opts);
    surface.addEventListener('touchcancel', end, opts);
    surface.addEventListener('mousedown', (e) => this.down(MOUSE_ID, e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => this.move(MOUSE_ID, e.clientX, e.clientY));
    window.addEventListener('mouseup', () => this.up(MOUSE_ID));
    window.addEventListener('keydown', (e) => {
      const b = KEYS[e.code];
      if (!b || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      this.keys |= b;
      if (!e.repeat) this.latched |= b;
    });
    window.addEventListener('keyup', (e) => { this.keys &= ~(KEYS[e.code] ?? 0); });
    window.addEventListener('blur', () => this.release());
  }

  sample(tick: number, playerId: number): InputFrame {
    const buttons = this.held() | this.latched;
    this.latched = 0;
    return { tick, playerId, buttons };
  }

  release(): void {
    this.fingers.length = 0;
    this.keys = 0;
    this.latched = 0;
  }

  private held(): number {
    let b = this.keys;
    for (const f of this.fingers) {
      if (f.side === 'right') b |= Button.Jump;
      else if (f.x - f.startX > SLIDE_PX) b |= Button.Right;
      else if (f.startX - f.x > SLIDE_PX) b |= Button.Left;
    }
    return b;
  }

  private down(id: number, x: number, y: number): void {
    this.up(id);
    const side = x < this.surface.clientWidth / 2 ? 'left' : 'right';
    this.fingers.push({ id, startX: x, x, y, side });
    if (side === 'right') this.latched |= Button.Jump;
  }
  private move(id: number, x: number, y: number): void {
    const f = this.fingers.find((q) => q.id === id);
    if (f) { f.x = x; f.y = y; }
  }
  private up(id: number): void {
    const i = this.fingers.findIndex((q) => q.id === id);
    if (i >= 0) this.fingers.splice(i, 1);
  }
}
