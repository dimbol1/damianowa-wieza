import type Phaser from 'phaser';
import { Button } from '../../core/input';
import type { App } from '../app';
import { bake } from '../art/bake';
import { drawPad, type PadIcon } from '../art/gameArt';
import { padLayout } from '../padLayout';

const IDLE = 0.3, PRESSED = 0.85;

/** Shows what the thumbs do. Reads the input, never changes it. */
export class ControlsOverlay {
  private readonly icons = {} as Record<PadIcon, Phaser.GameObjects.Image>;

  constructor(scene: Phaser.Scene, private readonly app: App) {
    const size = padLayout(app.view, false).radius * 2;
    for (const icon of ['ring', 'left', 'right', 'jump', 'knob'] as const) {
      bake(scene, `pad-${icon}`, size, size, (c) => drawPad(c, size, icon));
      this.icons[icon] = scene.add.image(0, 0, `pad-${icon}`);
    }
  }

  draw(buttons: number): void {
    const { touch } = this.app.input;
    const { dpr } = this.app.view;
    const { left, right, jump, ring, knob } = this.icons;
    const pads = padLayout(this.app.view, touch.leftHanded);
    const slide = touch.scheme === 'slide';
    let thumb = null;
    for (const f of touch.fingers) if (f.role === 'move') thumb = f;

    left.setVisible(!slide).setPosition(pads.left.x, pads.left.y).setAlpha(buttons & Button.Left ? PRESSED : IDLE);
    right.setVisible(!slide).setPosition(pads.right.x, pads.right.y).setAlpha(buttons & Button.Right ? PRESSED : IDLE);
    jump.setPosition(pads.jump.x, pads.jump.y).setAlpha(buttons & Button.Jump ? PRESSED : IDLE);

    const homeX = (pads.left.x + pads.right.x) / 2;
    ring.setVisible(slide).setAlpha(thumb ? 0.6 : IDLE)
      .setPosition(thumb ? thumb.originX * dpr : homeX, thumb ? thumb.y * dpr : pads.left.y);
    // The knob is exaggerated a little, so it can be seen around the thumb.
    knob.setVisible(slide).setAlpha(thumb ? PRESSED : IDLE)
      .setPosition(thumb ? (thumb.originX + (thumb.x - thumb.originX) * 1.6) * dpr : homeX, ring.y);
  }
}
