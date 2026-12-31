import { Button, type InputFrame, type InputSource } from '../core/input';
import { PressFilter, TouchControls } from './touchControls';

const MOUSE_ID = -1;
const KEYS: Record<string, number> = {
  ArrowLeft: Button.Left, KeyA: Button.Left, ArrowRight: Button.Right, KeyD: Button.Right,
  Space: Button.Jump, ArrowUp: Button.Jump, KeyW: Button.Jump,
};

/** `jump`, `hand`: a finger comes down to jump or to steer. */
export type TouchKind = 'jump' | 'hand' | 'other';
/** Ways to listen to fingers: touches of the picture, touches of an empty plate above it, and pointer events of that plate. */
export const WAYS = ['touch', 'plate', 'pointer'] as const;

/** Touch, mouse and keyboard for one local player. Coordinates are CSS pixels. */
export class ScreenInput implements InputSource {
  readonly touch = new TouchControls();
  /** Called for every event of a finger, for diagnostics. */
  onTouch: (what: TouchKind) => void = () => undefined;
  private readonly presses = new PressFilter();
  private keys = 0;
  private readonly touches: [string, (e: TouchEvent) => void][];
  private readonly pointers: [string, (e: PointerEvent) => void][];
  /** Nothing to see: whatever the phone looks up about a touched place, here is only an empty box. */
  private readonly plate = document.createElement('div');
  private way = 0;
  private touched = false;

  constructor(private readonly surface: HTMLElement) {
    const start = (id: number, x: number, y: number): void => { this.touched = true; this.onTouch(this.down(id, x, y) ? 'jump' : 'hand'); };
    const move = (id: number, x: number, y: number): void => { this.onTouch('other'); this.touch.move(id, x, y); };
    const end = (id: number): void => { this.onTouch('other'); this.touch.up(id); };
    const each = (f: (t: Touch) => void) => (e: TouchEvent): void => { e.preventDefault(); for (const t of e.changedTouches) f(t); };
    const finger = (f: (e: PointerEvent) => void) => (e: PointerEvent): void => { if (e.pointerType !== 'mouse') f(e); };
    this.touches = [
      ['touchstart', each((t) => start(t.identifier, t.clientX, t.clientY))], ['touchmove', each((t) => move(t.identifier, t.clientX, t.clientY))],
      ['touchend', each((t) => end(t.identifier))], ['touchcancel', each((t) => end(t.identifier))],
    ];
    this.pointers = [
      ['pointerdown', finger((e) => start(e.pointerId, e.clientX, e.clientY))], ['pointermove', finger((e) => move(e.pointerId, e.clientX, e.clientY))],
      ['pointerup', finger((e) => end(e.pointerId))], ['pointercancel', finger((e) => end(e.pointerId))],
    ];
    this.plate.className = 'plate';
    this.plate.hidden = true;
    surface.append(this.plate);
    for (const [type, f] of this.touches) surface.addEventListener(type, f as EventListener, { passive: false });
    surface.addEventListener('mousedown', (e) => { if (!this.touched) this.down(MOUSE_ID, e.clientX, e.clientY); });
    window.addEventListener('mousemove', (e) => this.touch.move(MOUSE_ID, e.clientX, e.clientY));
    window.addEventListener('mouseup', () => this.touch.up(MOUSE_ID));
    window.addEventListener('keydown', (e) => {
      const b = KEYS[e.code];
      if (!b || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      this.keys |= b;
      if (!e.repeat) this.presses.press(b);
    });
    window.addEventListener('keyup', (e) => { this.keys &= ~(KEYS[e.code] ?? 0); });
    window.addEventListener('blur', () => this.release());
  }

  /** Fingers that are down keep the names they came with, so it is only changed while there are none. `way`: a place in `WAYS`. */
  listen(way: number): void {
    if (way === this.way) return;
    const by = (n: number): [string, EventListener][] => (n === 2 ? this.pointers : this.touches) as [string, EventListener][];
    for (const [type, f] of by(this.way)) this.surface.removeEventListener(type, f);
    for (const [type, f] of by(way)) this.surface.addEventListener(type, f, { passive: false });
    this.way = way;
    this.plate.hidden = way === 0;
    this.touch.fingers.length = 0;
  }

  sample(tick: number, playerId: number): InputFrame {
    return { tick, playerId, buttons: this.presses.next(this.keys | this.touch.held()) };
  }

  /** Directions held now stay held, but a jump needs a new press. */
  settle(): void { this.presses.settle(); }

  release(): void {
    this.touch.fingers.length = 0;
    this.keys = 0;
    this.presses.settle();
  }

  private down(id: number, x: number, y: number): boolean {
    const jump = this.touch.down(id, x, y);
    if (jump) this.presses.press(Button.Jump);
    return jump;
  }
}
