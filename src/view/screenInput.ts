import { Button, type InputFrame, type InputSource } from '../core/input';
import { PressFilter, TouchControls } from './touchControls';

const MOUSE_ID = -1;
const KEYS: Record<string, number> = {
  ArrowLeft: Button.Left, KeyA: Button.Left, ArrowRight: Button.Right, KeyD: Button.Right,
  Space: Button.Jump, ArrowUp: Button.Jump, KeyW: Button.Jump,
};

export type TouchKind = 'tap' | 'lift' | 'move';

/** Touch, mouse and keyboard for one local player. Coordinates are CSS pixels. */
export class ScreenInput implements InputSource {
  readonly touch = new TouchControls();
  /** Called for every event of a finger, for diagnostics. */
  onTouch: (what: TouchKind) => void = () => undefined;
  private readonly presses = new PressFilter();
  private keys = 0;
  /** Ways to listen to the fingers. */
  private readonly listeners: [string, (e: TouchEvent) => void][];
  private light: boolean | null = null;
  private touched = false;

  constructor(private readonly surface: HTMLElement) {
    // The phone need not wait for our answer to a light listener, but then it also makes a mouse out of every tap.
    const stop = (e: TouchEvent): void => { this.touched = true; if (!this.light) e.preventDefault(); };
    const end = (e: TouchEvent): void => { stop(e); this.onTouch('lift'); for (const t of e.changedTouches) this.touch.up(t.identifier); };
    this.listeners = [
      ['touchstart', (e) => { stop(e); this.onTouch('tap'); for (const t of e.changedTouches) this.down(t.identifier, t.clientX, t.clientY); }],
      ['touchmove', (e) => { stop(e); this.onTouch('move'); for (const t of e.changedTouches) this.touch.move(t.identifier, t.clientX, t.clientY); }],
      ['touchend', end], ['touchcancel', end],
    ];
    this.listen(false);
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

  /** `light`: the phone does not ask us whether it may do something of its own with a touch. The style of the page forbids that anyway. */
  listen(light: boolean): void {
    if (light === this.light) return;
    this.light = light;
    for (const [type, f] of this.listeners) {
      this.surface.removeEventListener(type, f as EventListener);
      this.surface.addEventListener(type, f as EventListener, { passive: light });
    }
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
