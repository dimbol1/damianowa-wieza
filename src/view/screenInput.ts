import { Button, type InputFrame, type InputSource } from '../core/input';
import { PressFilter, TouchControls } from './touchControls';

const MOUSE_ID = -1;
const KEYS: Record<string, number> = {
  ArrowLeft: Button.Left, KeyA: Button.Left, ArrowRight: Button.Right, KeyD: Button.Right,
  Space: Button.Jump, ArrowUp: Button.Jump, KeyW: Button.Jump,
};

/** Touch, mouse and keyboard for one local player. Coordinates are CSS pixels. */
export class ScreenInput implements InputSource {
  readonly touch = new TouchControls();
  /** Called for every event of a finger, for diagnostics. */
  onTouch: () => void = () => undefined;
  private readonly presses = new PressFilter();
  private keys = 0;

  constructor(surface: HTMLElement) {
    const opts = { passive: false } as const;
    surface.addEventListener('touchstart', (e) => { e.preventDefault(); this.onTouch(); for (const t of e.changedTouches) this.down(t.identifier, t.clientX, t.clientY); }, opts);
    surface.addEventListener('touchmove', (e) => { e.preventDefault(); this.onTouch(); for (const t of e.changedTouches) this.touch.move(t.identifier, t.clientX, t.clientY); }, opts);
    const end = (e: TouchEvent) => { e.preventDefault(); this.onTouch(); for (const t of e.changedTouches) this.touch.up(t.identifier); };
    surface.addEventListener('touchend', end, opts);
    surface.addEventListener('touchcancel', end, opts);
    surface.addEventListener('mousedown', (e) => this.down(MOUSE_ID, e.clientX, e.clientY));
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

  private down(id: number, x: number, y: number): void {
    if (this.touch.down(id, x, y)) this.presses.press(Button.Jump);
  }
}
