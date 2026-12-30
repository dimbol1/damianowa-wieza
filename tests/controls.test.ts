import { describe, expect, it } from 'vitest';
import { Button } from '../src/core/input';
import { computeLayout } from '../src/view/layout';
import { padLayout } from '../src/view/padLayout';
import { PressFilter, TouchControls } from '../src/view/touchControls';

const { Left, Right, Jump } = Button;
function touch(scheme: 'slide' | 'buttons', leftHanded = false): TouchControls {
  return Object.assign(new TouchControls(), { scheme, leftHanded, middle: 200, split: leftHanded ? 300 : 100 });
}

describe('scheme A: slide', () => {
  it('turns around after a short move back, however far the thumb went', () => {
    const t = touch('slide');
    t.down(1, 60, 600);
    expect(t.held()).toBe(0);
    t.move(1, 68, 600);
    expect(t.held()).toBe(Right);
    t.move(1, 160, 600);
    expect(t.held()).toBe(Right);
    t.move(1, 130, 600);
    expect(t.held()).toBe(Left);
    t.up(1);
    expect(t.held()).toBe(0);
  });
  it('needs 20 px back to turn around, both ways', () => {
    for (const side of [1, -1]) {
      const t = touch('slide'), there = side > 0 ? Right : Left, back = side > 0 ? Left : Right;
      t.down(1, 100, 600);
      t.move(1, 100 + side * 60, 600);
      expect(t.held()).toBe(there);
      t.move(1, 100 + side * 40, 600);
      expect(t.held()).not.toBe(back);
      t.move(1, 100 + side * 39, 600);
      expect(t.held()).toBe(back);
    }
  });
  it('a trembling thumb neither turns nor lets go, and one that rests does not start', () => {
    const tremble = [3, -2, 1, -3, 2, 0, -1, 3, -3], t = touch('slide');
    t.down(1, 100, 600);
    for (const by of tremble) { t.move(1, 100 + by, 600 - by); expect(t.held()).toBe(0); }
    for (const [x, way] of [[130, Right], [70, Left]] as const) {
      t.move(1, x, 600);
      for (let i = 0; i < 20; i++) for (const by of tremble) { t.move(1, x + by, 600 + by); expect(t.held()).toBe(way); }
    }
  });
});

describe('scheme B: buttons', () => {
  it('uses the whole half of the screen and lets the thumb slide between buttons', () => {
    const t = touch('buttons');
    t.down(1, 40, 600);
    expect(t.held()).toBe(Left);
    t.move(1, 150, 580);
    t.down(2, 330, 600);
    expect(t.held()).toBe(Right | Jump);
  });
});

it('left-handed mode swaps the halves but not the directions', () => {
  for (const scheme of ['slide', 'buttons'] as const) {
    const t = touch(scheme, true);
    t.down(1, 50, 600);
    expect(t.held()).toBe(Jump);
    t.down(2, 310, 600);
    t.move(2, 340, 600);
    expect(t.held()).toBe(Jump | Right);
  }
  const layout = computeLayout(402, 700, { top: 0, right: 0, bottom: 0, left: 0 });
  for (const left of [false, true]) {
    const pads = padLayout({ dpr: 1, layout }, left);
    expect(pads.left.x).toBeLessThan(pads.right.x);
    expect(pads.right.x - pads.left.x).toBeGreaterThan(pads.radius * 2);
    expect(pads.jump.x < 201).toBe(left);
  }
});

describe('presses', () => {
  it('a tap shorter than a step still counts once', () => {
    const f = new PressFilter();
    f.press(Jump);
    expect([f.next(0), f.next(0)]).toEqual([Jump, 0]);
  });
  it('a second press while the first is held becomes a separate jump', () => {
    const f = new PressFilter();
    f.press(Jump);
    f.next(Jump);
    f.press(Jump);
    expect([f.next(Jump | Left), f.next(Jump | Left), f.next(Left)]).toEqual([Left, Jump | Left, Left]);
  });
  it('after a restart a held jump waits for a new press, a held direction does not', () => {
    const f = new PressFilter();
    f.settle();
    expect(f.next(Jump | Right)).toBe(Right);
    expect(f.next(Jump | Right)).toBe(Right);
    f.press(Jump);
    expect(f.next(Jump | Right)).toBe(Jump | Right);
  });
});
