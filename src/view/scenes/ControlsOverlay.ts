import Phaser from 'phaser';
import { Button } from '../../core/input';
import type { App } from '../app';
import { PAD_SIZE, type PadPart } from '../art/padArt';
import { padLayout } from '../padLayout';

/** How clearly the parts are seen at rest and pressed. High contrast shows everything fully. */
const GLASS = [0.6, 1] as const, SIGN = [0.7, 1] as const, KNOB = [0.4, 1] as const, ARROW = [0.55, 1] as const;
/** The way the thumb does not go. */
const OTHER = 0.25;
/** A pressed button is so much smaller, and its light goes out in so many frames. */
const SINK = 0.07, FADE = 7;
/** Middle and size of the two small arrows of the slider, in radii. */
const ARROW_AT = 0.66, ARROW_SIZE = 0.48;
const LIGHT = 0.5, VIOLET = 0xd678ff, LIME = 0xa8f04a;

type Image = Phaser.GameObjects.Image;
/** 0: at rest, 1: pressed. */
const between = ([rest, pressed]: readonly [number, number], k: number): number => rest + (pressed - rest) * k;

/** One lens: the light under it, the glass, the sign. */
interface Pad { light: Image; glass: Image; sign: Image; heat: number }

/** Shows what the thumbs do. Reads the input, never changes it. */
export class ControlsOverlay {
  private readonly left: Pad;
  private readonly right: Pad;
  private readonly jump: Pad;
  private readonly slider: Pad;
  private readonly arrows: Image[];
  private readonly knob: Image;
  private readonly calm: boolean;
  private readonly strong: boolean;

  constructor(private readonly scene: Phaser.Scene, private readonly app: App) {
    ({ calm: this.calm, contrast: this.strong } = app.look);
    // All lights lie below all glass, so they are drawn together.
    const lights = [VIOLET, VIOLET, LIME, VIOLET].map((color) => scene.add.image(0, 0, 'light', 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(color));
    const pad = (n: number, glass: PadPart, turn: number): Pad => ({ light: lights[n]!, glass: this.part(glass), sign: this.part('sign').setRotation(turn), heat: 0 });
    this.left = pad(0, 'glass', Math.PI);
    this.right = pad(1, 'glass', 0);
    this.jump = pad(2, 'glass-jump', -Math.PI / 2);
    this.slider = pad(3, 'glass', 0);
    this.slider.sign.setVisible(false);
    this.arrows = [this.part('sign').setRotation(Math.PI), this.part('sign')];
    this.knob = this.part('knob');
  }
  private part(name: PadPart): Image { return this.scene.add.image(0, 0, 'base', `pad-${name}`); }

  /** Lights up at once, goes out softly. */
  private warm(pad: Pad, on: boolean): number { return (pad.heat = on ? 1 : this.calm ? 0 : Math.max(0, pad.heat - 1 / FADE)); }
  private place(pad: Pad, x: number, y: number, radius: number, on: boolean, visible: boolean, sign: boolean): number {
    const k = this.warm(pad, on && visible), size = radius * (this.calm || !sign ? 1 : 1 - SINK * k);
    pad.light.setVisible(visible && k > 0).setPosition(x, y).setDisplaySize(radius * 3, radius * 3).setAlpha(k * LIGHT);
    pad.glass.setVisible(visible).setPosition(x, y).setDisplaySize(size * PAD_SIZE.glass, size * PAD_SIZE.glass).setAlpha(this.strong ? 1 : between(GLASS, k));
    pad.sign.setVisible(visible && sign).setPosition(x, y).setDisplaySize(size * PAD_SIZE.sign, size * PAD_SIZE.sign).setAlpha(this.strong ? 1 : between(SIGN, k));
    return k;
  }

  draw(buttons: number): void {
    const { touch } = this.app.input, { dpr } = this.app.view, { left, right, jump, radius } = padLayout(this.app.view, touch.leftHanded), slide = touch.scheme === 'slide';
    let thumb = null;
    for (const f of touch.fingers) if (f.role === 'move') thumb = f;
    this.place(this.left, left.x, left.y, radius, (buttons & Button.Left) !== 0, !slide, true);
    this.place(this.right, right.x, right.y, radius, (buttons & Button.Right) !== 0, !slide, true);
    this.place(this.jump, jump.x, jump.y, radius, (buttons & Button.Jump) !== 0, true, true);

    const x = thumb ? thumb.originX * dpr : (left.x + right.x) / 2, y = thumb ? thumb.y * dpr : left.y, way = buttons & Button.Left ? -1 : buttons & Button.Right ? 1 : 0;
    const k = this.place(this.slider, x, y, radius, !!thumb || way !== 0, slide, false);
    this.arrows.forEach((arrow, i) => {
      const side = i ? 1 : -1, size = radius * ARROW_SIZE * (way === side ? 1.2 : 1);
      arrow.setVisible(slide).setPosition(x + side * ARROW_AT * radius, y).setDisplaySize(size, size).setAlpha(way === side ? 1 : way ? OTHER : this.strong ? 1 : ARROW[0]);
    });
    // The knob is exaggerated a little, so it can be seen around the thumb. On a keyboard it follows the arrows.
    const off = thumb ? (thumb.x - thumb.originX) * 1.6 * dpr : way * 0.4 * radius;
    this.knob.setVisible(slide).setPosition(x + off, y).setDisplaySize(radius * PAD_SIZE.knob, radius * PAD_SIZE.knob).setAlpha(this.strong ? 1 : between(KNOB, k));
    this.slider.light.setX(x + off);
  }
}
