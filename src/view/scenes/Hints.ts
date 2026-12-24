import type Phaser from 'phaser';
import { TOWER } from '../../core/config';
import type { Texts } from '../../locales/pl';
import { TIPS, type Tip, type Tips } from '../../meta/tips';
import type { App } from '../app';
import { bake } from '../art/bake';

/** Middle of the text above the floor below it: between that edge and the lowest shape of the next platform. */
const ABOVE = 0.56;
/** Floor numbers hang under every fifth floor, so there is no room for words. */
const NUMBERED = 5;
/** Lowest and highest place on the screen, tower units above the lower edge of the view. */
const LOW = 9, WISHED = 12.4;
const FADE_FRAMES = 14;
const INK = 0xf4ecff, DONE = 0xa4ff4a;

/** What to say depends on how the player holds the phone. */
export function tipText(tip: Tip, t: Texts, how: 'slide' | 'buttons' | 'keys', leftHanded: boolean): string {
  const hand = leftHanded ? 1 : 0, { tip: words } = t;
  if (tip === 'run') return how === 'keys' ? words.runKeys : how === 'buttons' ? words.runButtons : words.runSlide[hand]!;
  if (tip === 'jump') return how === 'keys' ? words.jumpKeys : words.jumpTouch[hand]!;
  return words[tip];
}

/** Gap between two floors where a hint hangs. It belongs to the tower, so no platform ever covers it and it covers none. */
export function gapFor(cameraY: number): number {
  const floor = Math.floor((cameraY + WISHED - ABOVE) / TOWER.floorGap + 0.5);
  return (floor + 1) % NUMBERED === 0 ? floor + 1 : floor;
}

/** Short hints of the first climb, written between the floors behind the climber. */
export class Hints {
  private readonly image: Phaser.GameObjects.Image | null = null;
  private tip: Tip | null = null;
  private floor = 0;
  private shown = 0;

  constructor(private readonly scene: Phaser.Scene, private readonly app: App) {
    if (!app.saved.tips) return;
    const { view: { layout: { unit: u } }, texts } = app, how = app.byTouch ? app.saved.controls : 'keys';
    for (const tip of TIPS) this.write(tip, tipText(tip, texts, how, app.saved.leftHanded), u);
    this.image = scene.add.image(0, 0, `tip-${TIPS[0]}`).setVisible(false);
  }
  reset(): void { this.tip = null; this.shown = 0; }

  private write(tip: Tip, text: string, u: number): void {
    const most = (TOWER.width - 0.5) * u, font = (size: number) => `600 ${size}px "Barlow SC", sans-serif`, probe = document.createElement('canvas').getContext('2d')!;
    let size = Math.round(0.68 * u);
    probe.font = font(size);
    const wide = probe.measureText(text).width;
    if (wide > most) size = Math.floor((size * most) / wide);
    const w = Math.min(most, wide) + 0.5 * u, h = size * 1.5;
    bake(this.scene, `tip-${tip}`, w, h, (c) => {
      c.font = font(size);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = '#0b0a1f';
      c.shadowBlur = 0.16 * u;
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 3; i++) c.fillText(text, w / 2, h / 2);
    });
  }

  draw(tips: Tips, cameraY: number, toX: (x: number) => number, toY: (y: number) => number): void {
    const { image } = this;
    if (!image) return;
    if (tips.now !== this.tip) {
      this.tip = tips.now;
      this.shown = 0;
      if (this.tip) image.setTexture(`tip-${this.tip}`);
      this.floor = gapFor(cameraY);
    }
    // Carried out of sight by the camera: the same words again, higher up.
    if (this.floor * TOWER.floorGap + ABOVE - cameraY < LOW) { this.floor = gapFor(cameraY); this.shown = 0; }
    image.setVisible(!!this.tip && this.app.session.phase !== 'over');
    if (!this.tip) return;
    this.shown = Math.min(FADE_FRAMES, this.shown + 1);
    image.setPosition(toX(TOWER.width / 2), toY(this.floor * TOWER.floorGap + ABOVE)).setTint(tips.done ? DONE : INK).setAlpha((this.shown / FADE_FRAMES) * 0.92);
  }
}
