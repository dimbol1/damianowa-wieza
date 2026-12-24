import { Button } from '../core/input';
import type { Controls } from '../meta/save';

export interface Finger { id: number; x: number; y: number; originX: number; role: 'move' | 'jump' }

/** Thumb travel before a direction counts, and how far the centre may lag behind the thumb. CSS pixels. */
const DEAD_PX = 7;
export const TRAIL_PX = 20;

/** Turns fingers into buttons for both control schemes. No browser objects, so it can be tested. */
export class TouchControls {
  readonly fingers: Finger[] = [];
  scheme: Controls = 'slide';
  leftHanded = false;
  /** Middle of the screen and the line between the two direction buttons. */
  middle = 0;
  split = 0;

  /** Returns true when this touch is a jump. */
  down(id: number, x: number, y: number): boolean {
    this.up(id);
    const jump = this.leftHanded ? x < this.middle : x >= this.middle;
    this.fingers.push({ id, x, y, originX: x, role: jump ? 'jump' : 'move' });
    return jump;
  }

  move(id: number, x: number, y: number): void {
    const f = this.fingers.find((q) => q.id === id);
    if (!f) return;
    f.x = x;
    f.y = y;
    // The centre follows the thumb, so turning back never needs a long way.
    f.originX = Math.max(x - TRAIL_PX, Math.min(x + TRAIL_PX, f.originX));
  }

  up(id: number): void {
    const i = this.fingers.findIndex((q) => q.id === id);
    if (i >= 0) this.fingers.splice(i, 1);
  }

  held(): number {
    let jump = 0, direction = 0;
    // The newest moving finger decides, so a thumb put down again wins over a forgotten one.
    for (const f of this.fingers) {
      if (f.role === 'jump') jump = Button.Jump;
      else if (this.scheme === 'buttons') direction = f.x < this.split ? Button.Left : Button.Right;
      else if (f.x - f.originX > DEAD_PX) direction = Button.Right;
      else if (f.originX - f.x > DEAD_PX) direction = Button.Left;
      else direction = 0;
    }
    return jump | direction;
  }
}

/** Remembers presses shorter than a step and separates presses that overlap. */
export class PressFilter {
  private latched = 0;
  private lastJump = false;
  private muted = false;

  press(buttons: number): void { this.latched |= buttons; }

  /** Ignores a jump that is already held until it is pressed again. */
  settle(): void {
    this.latched = 0;
    this.lastJump = false;
    this.muted = true;
  }

  next(held: number): number {
    const fresh = (this.latched & Button.Jump) !== 0;
    let buttons = held | this.latched;
    if (fresh && this.lastJump) {
      // A second press while the first is still down: one step of release makes it a new jump.
      this.latched = Button.Jump;
      this.lastJump = false;
      return buttons & ~Button.Jump;
    }
    if (fresh || (held & Button.Jump) === 0) this.muted = false;
    if (this.muted) buttons &= ~Button.Jump;
    this.latched = 0;
    this.lastJump = (buttons & Button.Jump) !== 0;
    return buttons;
  }
}
